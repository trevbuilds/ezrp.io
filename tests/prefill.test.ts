import { expect, test } from "bun:test";

import { prefill } from "../src/lib/import/prefill";
import { emptyIntake, type Session } from "../src/lib/import/session";

const base = (over: Partial<Session> = {}): Session =>
  ({ intake: { ...emptyIntake }, runs: [], connects: {}, ...over }) as unknown as Session;

test("nothing known gives nothing to offer", () => {
  const s = base();
  for (const f of ["why-now", "legacy", "replaced", "description", "organisation"] as const)
    expect(prefill(s, f)).toBeNull();
});

test("why now and legacy system end offer each other's answer", () => {
  const s = base({ constraints: { legacy: "Apollo support ends 30 June 2027" } });
  expect(prefill(s, "why-now")).toEqual({
    answer: "Apollo support ends 30 June 2027",
    from: "the limits on your plan",
  });
  const t = base({ intake: { ...{ ...emptyIntake }, more: { "Why now": "End of support" } } });
  expect(prefill(t, "legacy")?.answer).toBe("End of support");
});

test("the description is built only from answers already given", () => {
  const s = base({
    intake: {
      ...{ ...emptyIntake },
      organisation: "Tallowbrook Council",
      vendor: "Oracle Fusion",
      more: { "Systems being replaced": "Ledgerline" },
    },
  });
  expect(prefill(s, "description")?.answer).toBe(
    "Replace Ledgerline with Oracle Fusion at Tallowbrook Council",
  );
  expect(
    prefill(base({ intake: { ...{ ...emptyIntake }, organisation: "X" } }), "description"),
  ).toBeNull();
});

test("systems being replaced come from the files, then the design", () => {
  const s = base({
    connects: {
      data: {
        systems: [
          { name: "Ledgerline", disposition: "retire" },
          { name: "Bank", disposition: "keep" },
        ],
      },
    },
  } as unknown as Partial<Session>);
  expect(prefill(s, "replaced")).toEqual({
    answer: "Ledgerline",
    from: "the How it connects page",
  });
});
