import { expect, test } from "bun:test";

import { sampleSession } from "@/content/sample-project";
import { packContents, testBook } from "@/lib/import/books";
import { inputText, mapRequirements } from "@/lib/import/phase2";
import { emptySession, type Session } from "@/lib/import/session";

const sample = () => ({ ...emptySession(), ...sampleSession() }) as Session;

test("the scenarios export with the requirement's own words and a result column", () => {
  const s = sample();
  const req = mapRequirements(s.runs)[0];
  s.tests = {
    status: "done",
    data: {
      scenarios: [
        {
          id: "T-01",
          title: "Pay a matched invoice",
          kind: "end-to-end",
          priority: "high",
          given: "A matched invoice",
          actions: ["Run payments", "Check the file"],
          expected: "The invoice is in the bank file once",
          data: "One supplier",
          tester: "Accounts payable",
          requirements: req ? [req.id] : [],
          map: s.runs[0]!.id,
          steps: [],
        },
      ],
    },
  };
  const rows = testBook(s)!.sheets[0]!.rows;
  expect(rows[0]).toContain("Result");
  expect(rows[1]).toContain("1. Run payments\n2. Check the file");
  if (req) expect(rows[1]).toContain(req.text);
  expect(packContents(s).find((x) => x.what === "Test scenarios")?.ready).toBe(true);
  expect(inputText.tests(s)).toContain("# Requirements");
});

test("nothing to export until scenarios exist", () => {
  expect(testBook(sample())).toBeNull();
});
