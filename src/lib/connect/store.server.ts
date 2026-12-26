/**
 * Where connections and the record of what was sent are kept. The rest of the
 * connector code talks to these interfaces, so tests can use plain objects.
 */
import { ConnectError } from "./errors";
import type { ConnectionView } from "./providers";

export type ConnectionRow = {
  id: string;
  user_id: string;
  provider: string;
  site_id: string;
  site_name: string;
  site_url: string;
  account_label: string | null;
  scopes: string;
  grant_id: string;
  /** Encrypted. */
  access_token: string | null;
  /** Encrypted. */
  refresh_token: string | null;
  expires_at: string | null;
  needs_reconnect_at: string | null;
  created_at: string;
  updated_at: string;
  revoked_at: string | null;
};

/** Encrypted tokens and when the access token runs out. */
export type StoredTokens = { access_token: string; refresh_token: string; expires_at: string };

export type NewConnection = StoredTokens &
  Pick<
    ConnectionRow,
    | "user_id"
    | "provider"
    | "site_id"
    | "site_name"
    | "site_url"
    | "account_label"
    | "scopes"
    | "grant_id"
  >;

export interface ConnectionStore {
  /** A person's own active connection. */
  get(userId: string, id: string): Promise<ConnectionRow | null>;
  /** Adds the site, or brings back the row it had before, so past sends still match. */
  put(row: NewConnection): Promise<void>;
  /** The ids of the sites a person has connected for one provider. */
  siteIds(userId: string, provider: string): Promise<string[]>;
  /** Gives every site under one sign-in the new tokens. */
  saveTokens(grantId: string, tokens: StoredTokens): Promise<void>;
  markReconnect(grantId: string): Promise<void>;
}

export type Push = { remoteId: string; remoteKey: string };

export interface PushStore {
  load(externalIds: string[]): Promise<Map<string, Push>>;
  save(externalId: string, push: Push): Promise<void>;
}

type DbError = { code?: string; message?: string };

/** Untyped on purpose: these tables aren't in the generated types. */
async function db() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as unknown as {
    from: (table: string) => any; // eslint-disable-line @typescript-eslint/no-explicit-any
  };
}

function check(error: DbError | null) {
  if (!error) return;
  console.error("connections store", error.code, error.message);
  if (error.code === "42P01" || error.code === "PGRST205")
    throw new ConnectError("setup", "Connections aren't set up on this site yet.");
  throw new ConnectError(
    "save",
    "We couldn't reach your saved connections. Try again in a minute.",
  );
}

const now = () => new Date().toISOString();

export const connectionStore: ConnectionStore = {
  async get(userId, id) {
    const { data, error } = await (
      await db()
    )
      .from("connections")
      .select("*")
      .eq("id", id)
      .eq("user_id", userId)
      .is("revoked_at", null)
      .maybeSingle();
    check(error);
    return (data as ConnectionRow | null) ?? null;
  },
  async put(row) {
    const client = await db();
    const table = (name: string) => client.from(name);
    const values = {
      ...row,
      needs_reconnect_at: null,
      revoked_at: null,
      created_at: now(),
      updated_at: now(),
    };
    const existing = async () => {
      // The active row if there is one, otherwise the latest disconnected one.
      const { data, error } = await table("connections")
        .select("id, revoked_at")
        .eq("user_id", row.user_id)
        .eq("provider", row.provider)
        .eq("site_id", row.site_id)
        .order("updated_at", { ascending: false });
      check(error);
      const rows = (data ?? []) as { id: string; revoked_at: string | null }[];
      return (rows.find((r) => !r.revoked_at) ?? rows[0])?.id;
    };
    let id = await existing();
    if (!id) {
      const { error } = await table("connections").insert(values);
      // 23505: another tab added it a moment ago.
      if (error?.code !== "23505") return check(error);
      id = await existing();
    }
    const { error } = await table("connections").update(values).eq("id", id);
    check(error);
  },
  async siteIds(userId, provider) {
    const { data, error } = await (
      await db()
    )
      .from("connections")
      .select("site_id")
      .eq("user_id", userId)
      .eq("provider", provider)
      .is("revoked_at", null);
    check(error);
    return ((data ?? []) as { site_id: string }[]).map((r) => r.site_id);
  },
  async saveTokens(grantId, tokens) {
    const { error } = await (
      await db()
    )
      .from("connections")
      .update({ ...tokens, needs_reconnect_at: null, updated_at: now() })
      .eq("grant_id", grantId)
      .is("revoked_at", null);
    check(error);
  },
  async markReconnect(grantId) {
    const { error } = await (
      await db()
    )
      .from("connections")
      .update({
        access_token: null,
        refresh_token: null,
        needs_reconnect_at: now(),
        updated_at: now(),
      })
      .eq("grant_id", grantId)
      .is("revoked_at", null);
    check(error);
  },
};

/** The person's active connections, without tokens. */
export async function listFor(userId: string): Promise<ConnectionView[]> {
  const { data, error } = await (
    await db()
  )
    .from("connections")
    .select(
      "id, provider, site_name, site_url, account_label, needs_reconnect_at, updated_at, created_at",
    )
    .eq("user_id", userId)
    .is("revoked_at", null)
    .order("created_at", { ascending: true });
  check(error);
  return ((data ?? []) as ConnectionRow[]).map((r) => ({
    id: r.id,
    provider: r.provider,
    siteName: r.site_name,
    siteUrl: r.site_url,
    accountLabel: r.account_label,
    connectedAt: r.created_at,
    needsReconnect: !!r.needs_reconnect_at,
  }));
}

/** Soft: the row stays, the tokens go. */
export async function revoke(userId: string, id: string): Promise<void> {
  const { error } = await (
    await db()
  )
    .from("connections")
    .update({ access_token: null, refresh_token: null, revoked_at: now(), updated_at: now() })
    .eq("id", id)
    .eq("user_id", userId)
    .is("revoked_at", null);
  check(error);
}

/** What one of our projects has already sent to one place. */
export function pushStore(of: {
  userId: string;
  connectionId: string;
  project: string;
  target: string;
}): PushStore {
  return {
    async load(externalIds) {
      const out = new Map<string, Push>();
      for (let i = 0; i < externalIds.length; i += 50) {
        const { data, error } = await (
          await db()
        )
          .from("connection_pushes")
          .select("external_id, remote_id, remote_key")
          .eq("connection_id", of.connectionId)
          .eq("target", of.target)
          .eq("project_key", of.project)
          .in("external_id", externalIds.slice(i, i + 50));
        check(error);
        for (const r of (data ?? []) as {
          external_id: string;
          remote_id: string;
          remote_key: string;
        }[])
          out.set(r.external_id, { remoteId: r.remote_id, remoteKey: r.remote_key });
      }
      return out;
    },
    async save(externalId, push) {
      const { error } = await (await db()).from("connection_pushes").upsert(
        {
          user_id: of.userId,
          connection_id: of.connectionId,
          project_key: of.project,
          target: of.target,
          external_id: externalId,
          remote_id: push.remoteId,
          remote_key: push.remoteKey,
          updated_at: now(),
        },
        { onConflict: "connection_id,target,project_key,external_id" },
      );
      check(error);
    },
  };
}
