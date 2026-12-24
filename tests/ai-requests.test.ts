/** What goes to the AI service has to be something it accepts. */
import { expect, test } from "bun:test";

import { benefitsJsonSchema } from "@/lib/import/benefits";
import * as phase2 from "@/lib/import/phase2";
import { layersJsonSchema, mapJsonSchema, outlineJsonSchema } from "@/lib/import/process-map";
import { startMaps, startOutline } from "@/lib/import/run";
import { getSession, setSession } from "@/lib/import/session";
import { setOwnKey } from "@/lib/allowance";
import { fakeAi, files, tallowbrook } from "./ai";

type Schema = { properties?: Record<string, Schema>; required?: string[]; items?: Schema };

function size(s: Schema): { fields: number; lists: number } {
  const inside = [...Object.values(s.properties ?? {}), ...(s.items ? [s.items] : [])].map(size);
  return {
    fields: Object.keys(s.properties ?? {}).length + inside.reduce((n, x) => n + x.fields, 0),
    lists: (s.items ? 1 : 0) + inside.reduce((n, x) => n + x.lists, 0),
  };
}

/**
 * On 9 December the map's answer format grew to 83 fields and 20 lists, and the
 * AI service refused every map from then on. The map as it was before (39 fields,
 * 10 lists) drew fine, so everything stays close to that. Try a bigger one live
 * before raising these.
 */
test("no answer format is bigger than one the AI service is known to accept", () => {
  const schemas = {
    outlineJsonSchema,
    mapJsonSchema,
    layersJsonSchema,
    benefitsJsonSchema,
    ...Object.fromEntries(Object.entries(phase2).filter(([k]) => k.endsWith("JsonSchema"))),
  };
  expect(Object.keys(schemas).length).toBeGreaterThan(7);
  for (const [name, schema] of Object.entries(schemas)) {
    const { fields, lists } = size(schema as Schema);
    expect([name, fields <= 50, lists <= 12]).toEqual([name, true, true]);
  }
});

async function drawMaps(own: Record<string, unknown> = {}) {
  const sent = fakeAi(own);
  setOwnKey("sk-ant-test_key_only_000000000000000");
  setSession({ workbooks: files() });
  await startOutline();
  await startMaps();
  return sent;
}

test("each map asks for its people and requirements once it is drawn", async () => {
  const sent = await drawMaps();
  const { runs } = getSession();
  const maps = sent.filter((r) => r.mode === "map");
  const layers = sent.filter((r) => r.mode === "layers");
  expect(layers).toHaveLength(maps.length);
  expect(layers[0]!.drawn).toContain("Step 1 (");
  const id = runs[0]!.id as keyof typeof tallowbrook.maps;
  expect(runs[0]!.map.requirements as unknown).toEqual(tallowbrook.maps[id].requirements);
  expect(runs[0]!.map.stakeholders?.length).toBeGreaterThan(0);
});

test("a map stands when its people and requirements can't be read", async () => {
  await drawMaps({ layers: "not a list" });
  const { runs } = getSession();
  expect(runs.every((r) => r.status === "done" && !!r.map.steps?.length)).toBe(true);
});
