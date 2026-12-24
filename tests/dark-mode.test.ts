/**
 * Pages use fixed light colours that styles.css swaps in dark mode, one rule a
 * colour. A colour with no rule leaves a white panel with pale text on it.
 */
import { expect, test } from "bun:test";
import { Glob } from "bun";

const css = await Bun.file("src/styles.css").text();

function light(hex: string): number {
  const h = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r! + 0.587 * g! + 0.114 * b!;
}

/** Not swapped on purpose: the cream tab on the navy header, and the signed-in home, which stays light. */
const ON_PURPOSE = new Set(["bg-[#f6f1ea]", "bg-[#d2d2d7]"]);

test("every fixed light panel and dark text colour has a dark mode swap", async () => {
  const missing = new Set<string>();
  for await (const file of new Glob("src/{components,routes}/**/*.tsx").scan(".")) {
    if (/admin/i.test(file)) continue;
    const src = await Bun.file(file).text();
    for (const [cls, kind, hex] of src.matchAll(
      /(?<![\w:-])(bg|text)-\[#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\](?:\/\d+)?(?![\w/])/g,
    )) {
      const needs = kind === "bg" ? light(hex!) > 0.8 : light(hex!) < 0.45;
      const rule = `.${cls.replace(/[[\]#/]/g, (c) => `\\${c}`)}:not(`;
      if (needs && !ON_PURPOSE.has(cls) && !css.includes(rule)) missing.add(cls);
    }
  }
  expect([...missing]).toEqual([]);
});
