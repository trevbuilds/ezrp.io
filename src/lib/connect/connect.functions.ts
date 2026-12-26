import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { controlSchema, pageDocSchema, storageOf, tooBig } from "./confluence-map";
import { ConnectError } from "./errors";
import { MAX_TASKS, sendTaskSchema } from "./jira-map";
import {
  configured,
  liveProvider,
  PROVIDERS,
  providerState,
  sharingApp,
  type ConnectionView,
  type ProviderState,
} from "./providers";

/** Lets our own wording through and keeps everything else out of the page. */
async function plainly<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof ConnectError) throw new Error(error.message);
    console.error("connections", error);
    throw new Error("That didn't work. Try again in a minute.");
  }
}

export type Connections = {
  providers: { id: string; state: ProviderState }[];
  connections: ConnectionView[];
  /** Why the list couldn't be read, when it couldn't. */
  problem: string | null;
};

/** What can be connected and what this person has connected. No tokens. */
export const listConnections = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Connections> => {
    const providers = PROVIDERS.map((p) => ({ id: p.id, state: providerState(p) }));
    // Nothing is switched on, so there is nothing to look up.
    if (!providers.some((p) => p.state === "ready"))
      return { providers, connections: [], problem: null };
    try {
      const { listFor } = await import("./store.server");
      return { providers, connections: await listFor(context.userId as string), problem: null };
    } catch (error) {
      if (!(error instanceof ConnectError)) console.error("connections", error);
      return {
        providers,
        connections: [],
        problem:
          error instanceof ConnectError
            ? error.message
            : "We couldn't read your connections just now.",
      };
    }
  });

/** Where to send the person so they can approve access. */
export const startConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ provider: z.string().max(40), returnTo: z.string().max(300) }).parse(d),
  )
  .handler(({ data, context }) =>
    plainly(async () => {
      const provider = liveProvider(data.provider);
      if (!provider || !configured(provider))
        throw new ConnectError("setup", "This connection isn't switched on yet.");
      const userId = context.userId as string;
      const { safeReturnPath, STATE_MINUTES } = await import("./crypto.server");
      const { authorizeUrl, CALLBACK_PATH, NONCE_COOKIE } = await import("./oauth.server");
      const { listFor } = await import("./store.server");
      // Finds a missing table now, not after the person has approved access.
      const mine = await listFor(userId);
      const also = sharingApp(provider).filter((p) => mine.some((c) => c.provider === p.id));
      const { getRequestUrl, setCookie } = await import("@tanstack/react-start/server");
      const { origin, protocol } = getRequestUrl({ xForwardedHost: true, xForwardedProto: true });
      const { url, nonce } = await authorizeUrl(
        provider,
        { userId, origin, returnTo: safeReturnPath(data.returnTo) ?? "/project" },
        also,
      );
      setCookie(NONCE_COOKIE, nonce, {
        path: CALLBACK_PATH,
        httpOnly: true,
        sameSite: "lax",
        secure: protocol === "https:",
        maxAge: STATE_MINUTES * 60,
      });
      return { url };
    }),
  );

export const disconnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(({ data, context }) =>
    plainly(async () => {
      const { revoke } = await import("./store.server");
      await revoke(context.userId as string, data.id);
      return { ok: true };
    }),
  );

/** One of this person's own connections, ready to use. */
async function siteFor(provider: "jira" | "confluence", userId: string, connectionId: string) {
  const { connectionStore } = await import("./store.server");
  const { freshToken } = await import("./oauth.server");
  const row = await connectionStore.get(userId, connectionId);
  if (!row || row.provider !== provider)
    throw new ConnectError("refused", "That site isn't connected any more.");
  return {
    siteId: row.site_id,
    siteUrl: row.site_url,
    accessToken: await freshToken(row, connectionStore),
  };
}

export const jiraTargets = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ connectionId: z.string().uuid() }).parse(d))
  .handler(({ data, context }) =>
    plainly(async () => {
      const { jiraProjects } = await import("./jira.server");
      const site = await siteFor("jira", context.userId as string, data.connectionId);
      return { projects: await jiraProjects(site) };
    }),
  );

export const sendTasksToJira = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        connectionId: z.string().uuid(),
        /** Our saved project. */
        project: z.string().uuid(),
        /** The Jira project's key. */
        projectKey: z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,254}$/),
        tasks: z.array(sendTaskSchema).min(1).max(MAX_TASKS),
      })
      .parse(d),
  )
  .handler(({ data, context }) =>
    plainly(async () => {
      const userId = context.userId as string;
      const { pushStore } = await import("./store.server");
      const { pushTasks } = await import("./jira.server");
      const site = await siteFor("jira", userId, data.connectionId);
      const store = pushStore({
        userId,
        connectionId: data.connectionId,
        project: data.project,
        target: data.projectKey,
      });
      return pushTasks(site, data.projectKey, data.tasks, store);
    }),
  );

export const confluenceTargets = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ connectionId: z.string().uuid() }).parse(d))
  .handler(({ data, context }) =>
    plainly(async () => {
      const { confluenceSpaces } = await import("./confluence.server");
      return confluenceSpaces(
        await siteFor("confluence", context.userId as string, data.connectionId),
      );
    }),
  );

/** The page is sent as blocks and turned into markup here, so the browser never supplies markup. */
export const publishScopeToConfluence = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => {
    if (tooBig(d)) throw new Error("This scope statement is too long to publish as one page.");
    return z
      .object({
        connectionId: z.string().uuid(),
        /** Our saved project. */
        projectKey: z.string().uuid(),
        spaceKey: z.string().regex(/^[A-Za-z0-9~._-]{1,255}$/),
        parentId: z
          .string()
          .regex(/^\d{1,20}$/)
          .optional(),
        title: z.string().trim().min(1).max(2000),
        doc: pageDocSchema,
        control: controlSchema,
      })
      .parse(d);
  })
  .handler(({ data, context }) =>
    plainly(async () => {
      const userId = context.userId as string;
      const { pushStore } = await import("./store.server");
      const { publishPage } = await import("./confluence.server");
      const site = await siteFor("confluence", userId, data.connectionId);
      const store = pushStore({
        userId,
        connectionId: data.connectionId,
        project: data.projectKey,
        target: data.spaceKey,
      });
      return publishPage(
        site,
        {
          spaceKey: data.spaceKey,
          parentId: data.parentId,
          title: data.title,
          storage: storageOf(data.doc, data.control),
          externalId: "scope-statement",
        },
        store,
      );
    }),
  );
