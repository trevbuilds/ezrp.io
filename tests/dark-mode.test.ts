/**
 * Pages use fixed light colours that styles.css swaps in dark mode, one rule a
 * colour. A colour with no rule leaves a white panel with pale text on it.
 */
import { expect, test } from "bun:test";
import { Glob } from "bun";

const css = await Bun.file("src/styles.css").text();

/** White paper in both modes, dark ink on it: documents drawn on the homepage, and print. */
const PAPER = /home\/(Deliverables|FirmCover)|PrintBrand/;
/** The ink used on the yellow marker, which is the same yellow in both modes. */
const MARKER_INK = "0f2a20";

function light(hex: string): number {
  const h = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r! + 0.587 * g! + 0.114 * b!;
}

test("every fixed light panel and dark text colour has a dark mode swap", async () => {
  const missing = new Set<string>();
  for await (const file of new Glob("src/{components,routes}/**/*.tsx").scan(".")) {
    if (/admin/i.test(file) || PAPER.test(file)) continue;
    const src = await Bun.file(file).text();
    for (const [cls, kind, hex] of src.matchAll(
      /(?<![\w:-])(bg|text)-\[#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\](?:\/\d+)?(?![\w/])(?! dark:)/g,
    )) {
      if (hex === MARKER_INK) continue;
      const needs = kind === "bg" ? light(hex!) > 0.8 : light(hex!) < 0.45;
      const rule = `.${cls.replace(/[[\]#/]/g, (c) => `\\${c}`)}:not(`;
      if (needs && !css.includes(rule)) missing.add(cls);
    }
    for (const [cls, tint] of src.matchAll(/(?<![\w:-])bg-white\/(\d+)(?!\w)/g))
      if (Number(tint) >= 50 && !css.includes(`.${cls.replace("/", "\\/")}:not(`)) missing.add(cls);
  }
  expect([...missing]).toEqual([]);
});

test("colours written as oklch have a dark mode swap too", async () => {
  const missing = new Set<string>();
  for await (const file of new Glob("src/{components,routes}/**/*.tsx").scan(".")) {
    if (/admin/i.test(file) || PAPER.test(file)) continue;
    const src = await Bun.file(file).text();
    for (const [cls, kind, l] of src.matchAll(
      /(?<![\w:-])(bg|text)-\[oklch\((0?\.\d+)_[^)\]]*\)\](?:\/\d+)?(?! dark:)/g,
    )) {
      const lightness = Number(l);
      const needs = kind === "bg" ? lightness > 0.9 || lightness < 0.3 : lightness < 0.5;
      const rule = `.${cls.replace(/[[\]()./]/g, (c) => `\\${c}`)}:not(`;
      if (needs && !css.includes(rule)) missing.add(cls);
    }
  }
  expect([...missing]).toEqual([]);
});

test("the systems diagram and the benefit chart draw in colours dark mode can change", async () => {
  for (const file of ["src/routes/app/design.tsx", "src/routes/app/benefit.tsx"]) {
    const src = await Bun.file(file).text();
    expect(src.match(/(?:stroke|fill)="#(?:313131|eee|0d2c1e)"/g)).toBeNull();
  }
  const design = await Bun.file("src/routes/app/design.tsx").text();
  const maps = design.slice(design.indexOf("const BORDER"), design.indexOf("type ConnectView"));
  expect(maps).not.toContain("oklch(");
});

test("the blueprint page's own stylesheet keeps its light colours in variables", async () => {
  const sheet = await Bun.file("src/components/service-design.css").text();
  const [tokens, rest] = [
    sheet.slice(0, sheet.indexOf(".ezd .why {")),
    sheet.slice(sheet.indexOf(".ezd .why {")),
  ];
  expect(rest.match(/background:[^;]*(#fff|#f\w{5}|oklch\(0\.9)/g)).toBeNull();
  const names = (block: string) => new Set([...block.matchAll(/(--[\w-]+):/g)].map((m) => m[1]!));
  const at = tokens.indexOf("html.dark .ezd");
  expect(at).toBeGreaterThan(0);
  const dark = names(tokens.slice(at));
  expect([...names(tokens.slice(0, at))].filter((n) => !dark.has(n))).toEqual([]);
});
