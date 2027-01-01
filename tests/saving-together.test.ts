/** The save engine against a stand-in for the database, with somebody else saving too. */
import { afterAll, beforeAll, expect, test } from "bun:test";

import type { PartialMap } from "@/lib/import/process-map";
import {
  getSession,
  isReadOnly,
  setSession,
  type MapRun,
  type Session,
} from "@/lib/import/session";
import {
  currentProjectId,
  flushProject,
  openProject,
  refreshProject,
  setProjectUser,
} from "@/lib/saved-projects";
import { copy, tallowbrook } from "./ai";

const ME = "00000000-0000-4000-8000-000000000001";
const OTHER = "00000000-0000-4000-8000-000000000002";
type Row = {
  id: string;
  user_id: string;
  name: string;
  data: Partial<Session>;
  created_at: string;
  updated_at: string;
};
const rows = new Map<string, Row>();
let role: string | null = null;
let clock = 0;
const tick = () => `2027-01-01T00:00:${String(++clock).padStart(2, "0")}.000001+00:00`;
const real = globalThis.fetch;

beforeAll(() => {
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    const q = (k: string) => url.searchParams.get(k)?.replace(/^eq\./, "");
    const reply = (list: unknown[], one: boolean) =>
      one && list.length !== 1
        ? Response.json(
            { code: "PGRST116", details: `The result contains ${list.length} rows`, message: "" },
            { status: 406 },
          )
        : Response.json(one ? list[0] : list);
    const one = new Headers(init?.headers).get("accept")?.includes("pgrst.object") ?? false;
    if (url.pathname.endsWith("/project_members"))
      return reply(role ? [{ project_id: q("project_id"), role }] : [], one);
    if (!url.pathname.endsWith("/saved_projects")) return Response.json({});
    const method = init?.method ?? "GET";
    if (method === "POST") {
      const body = JSON.parse(String(init!.body)) as Row;
      if (rows.has(body.id)) return Response.json({ code: "23505" }, { status: 409 });
      const at = tick();
      rows.set(body.id, { ...body, user_id: ME, created_at: at, updated_at: at });
      return reply([rows.get(body.id)], one);
    }
    const found = [...rows.values()].filter(
      (r) =>
        (!q("id") || r.id === q("id")) &&
        (!q("updated_at") || r.updated_at === q("updated_at")) &&
        (r.user_id === ME || role),
    );
    if (method === "PATCH")
      for (const r of found)
        Object.assign(r, JSON.parse(String(init!.body)), { updated_at: tick() });
    return reply(found, one);
  }) as typeof fetch;
});
afterAll(async () => {
  await setProjectUser(null);
  globalThis.fetch = real;
});

const [mapId, map] = Object.entries(tallowbrook.maps as unknown as Record<string, PartialMap>)[0]!;
const saved = async () => {
  flushProject();
  await Bun.sleep(30);
};

test("a save over somebody else's keeps both, and news from elsewhere arrives", async () => {
  await setProjectUser(ME);
  setSession({
    runs: [{ id: mapId, name: mapId, covers: "", status: "done", map: copy(map) }] as MapRun[],
  });
  await saved();
  const row = rows.get(currentProjectId()!)!;
  expect(row.data.runs).toHaveLength(1);

  // Somebody else saves while I am editing something different.
  const theirs = (change: (d: Partial<Session>) => void) => {
    row.data = copy(row.data);
    change(row.data);
    row.updated_at = tick();
  };
  theirs((d) => (d.project = { sponsor: "CFO" }));
  setSession((s) => ({ intake: { ...s.intake, organisation: "Tallowbrook" } }));
  await saved();
  expect(row.data.project?.sponsor).toBe("CFO");
  expect(row.data.intake?.organisation).toBe("Tallowbrook");
  expect(getSession().project?.sponsor).toBe("CFO");

  // With nothing of mine waiting, their next save just appears, and isn't saved back.
  await saved();
  theirs((d) => (d.project = { sponsor: "CEO" }));
  const at = row.updated_at;
  await refreshProject();
  expect(getSession().project?.sponsor).toBe("CEO");
  await saved();
  expect(row.updated_at).toBe(at);
});

test("a project shared to read opens locked, follows the owner, and closes when access ends", async () => {
  const data = { ...copy(rows.get(currentProjectId()!)!.data), project: { name: "Shared one" } };
  const id = "00000000-0000-4000-8000-0000000000aa";
  const at = tick();
  rows.set(id, { id, user_id: OTHER, name: "Shared one", data, created_at: at, updated_at: at });
  role = "view";
  await openProject(id);
  const row = rows.get(id)!;
  expect(getSession().project?.name).toBe("Shared one");
  expect(isReadOnly()).toBe(true);
  setSession({ project: { name: "Changed" } });
  await saved();
  expect(row.updated_at).toBe(at);
  expect(getSession().project?.name).toBe("Shared one");

  // The owner makes them an editor, so the same tab can change things.
  role = "edit";
  await refreshProject();
  expect(isReadOnly()).toBe(false);
  setSession({ project: { name: "Changed" } });
  await saved();
  expect(row.data.project?.name).toBe("Changed");

  // And then takes them off.
  role = null;
  await refreshProject();
  expect(getSession().runs).toEqual([]);
  expect(currentProjectId()).toBeNull();
});
