import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { HARVEST_PACK_IDS, type HarvestPackId } from "@/content/packs";

/**
 * Admin server functions for the Library web harvest queue.
 * All writes use the service role after an email allowlist check.
 */

async function assertAdmin(claims: Record<string, unknown>) {
  const { requireAdmin } = await import("@/lib/admin.server");
  requireAdmin(claims);
}

const Pack = z.enum(HARVEST_PACK_IDS);
const Facet = z.enum(["au", "global"]).nullable();
const Status = z.enum(["pending", "accepted", "rejected"]);

export const listHarvestSeeds = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { listSeeds, harvestBudget } = await import("./harvest.server");
    const [seeds, budget] = await Promise.all([listSeeds(), harvestBudget()]);
    return { seeds, budget };
  });

export const listHarvestSeedHistory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ seedId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { listSeedHistory } = await import("./harvest.server");
    return listSeedHistory(data.seedId);
  });

export const setHarvestSeedEnabled = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ id: z.string().uuid(), enabled: z.boolean() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { setSeedEnabled, listSeeds } = await import("./harvest.server");
    await setSeedEnabled(data.id, data.enabled);
    return { seeds: await listSeeds() };
  });

export const addHarvestSeed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        pack: Pack,
        kind: z.enum(["url", "query"]),
        value: z.string().trim().min(3).max(2000),
        label: z.string().trim().min(1).max(200),
        facet: Facet,
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { addSeed, listSeeds } = await import("./harvest.server");
    await addSeed({
      pack: data.pack as HarvestPackId,
      kind: data.kind,
      value: data.value,
      label: data.label,
      facet: data.facet,
    });
    return { seeds: await listSeeds() };
  });

export const runLibraryHarvest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        pack: Pack.optional(),
        /** Omit or raise to cover all enabled seeds (budget still gates). */
        limit: z.number().int().min(1).max(500).optional(),
        runId: z.string().max(60).optional(),
      })
      .optional()
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { runHarvest } = await import("./harvest.server");
    const opts: { pack?: HarvestPackId; limit?: number; runId?: string } = {};
    if (data?.runId) opts.runId = data.runId;
    if (data?.pack) opts.pack = data.pack;
    if (data?.limit != null) opts.limit = data.limit;
    return runHarvest(opts);
  });

export const listHarvestQueue = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ status: Status }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { listQueue, harvestBudget } = await import("./harvest.server");
    const [queue, budget] = await Promise.all([listQueue(data.status), harvestBudget()]);
    return { ...queue, budget };
  });

export const reviewHarvestItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        action: z.enum(["accept", "reject", "reopen"]),
        reason: z.string().max(400).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { reviewItem } = await import("./harvest.server");
    const payload: { id: string; action: "accept" | "reject" | "reopen"; reason?: string } = {
      id: data.id,
      action: data.action,
    };
    if (data.reason != null) payload.reason = data.reason;
    const row = await reviewItem(payload);
    return { row };
  });

export const searchHarvestWeb = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ query: z.string().trim().min(3).max(300) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { searchWeb } = await import("./harvest.server");
    return searchWeb(data.query);
  });

export const addHarvestWebResults = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        pack: z.union([Pack, z.literal("auto")]),
        query: z.string().max(300).optional(),
        urls: z.array(z.string().url().max(2000)).min(1).max(8),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { addWebResults } = await import("./harvest.server");
    return addWebResults({
      pack: data.pack as HarvestPackId | "auto",
      ...(data.query ? { query: data.query } : {}),
      urls: data.urls,
    });
  });

export type HarvestProgress = {
  started: boolean;
  seeds: number | null;
  resolving: string | null;
  done: number;
  total: number | null;
  spent: number | null;
  cap: number | null;
  finished: boolean;
  recent: { at: string; message: string; outcome: string | null }[];
};

/** Poll while a run is going: reads that run's log rows only. */
export const getHarvestProgress = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ runId: z.string().min(1).max(60) }).parse(d))
  .handler(async ({ data, context }): Promise<HarvestProgress> => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows } = await supabaseAdmin
      .from("usage_events" as never)
      .select("at, meta")
      .eq("subject", "log:sys")
      .eq("kind", "log:harvest")
      .contains("meta", { run: data.runId } as never)
      .order("id", { ascending: true })
      .limit(1000);
    const list = (rows ?? []) as unknown as { at: string; meta: Record<string, unknown> }[];
    const out: HarvestProgress = {
      started: list.length > 0,
      seeds: null,
      resolving: null,
      done: 0,
      total: null,
      spent: null,
      cap: null,
      finished: false,
      recent: [],
    };
    for (const r of list) {
      const m = r.meta;
      if (typeof m["spent"] === "number") out.spent = m["spent"];
      if (typeof m["cap"] === "number") out.cap = m["cap"];
      if (m["step"] === "start") out.seeds = Number(m["seeds"] ?? 0);
      if (m["step"] === "resolve") out.resolving = String(m["label"] ?? "");
      if (m["step"] === "plan") out.total = Number(m["total"] ?? 0);
      if (m["step"] === "page") out.done = Number(m["done"] ?? out.done);
      if (m["step"] === "done") out.finished = true;
      out.recent.push({
        at: r.at,
        message: String(m["message"] ?? ""),
        outcome: typeof m["outcome"] === "string" ? m["outcome"] : null,
      });
    }
    out.recent = out.recent.slice(-12).reverse();
    return out;
  });
