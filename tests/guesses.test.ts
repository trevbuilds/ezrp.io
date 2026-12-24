/** First guesses from the notes: better none than a wrong one. */
import { expect, test } from "bun:test";

import { guessFromNotes } from "@/lib/import/guesses";
import type { Workbook } from "@/lib/import/workbook";

const notes = (text: string) =>
  [{ name: "notes.txt", sheets: [{ name: "Document", rows: [[text]] }] }] as unknown as Workbook[];

test("paying suppliers doesn't make an organisation a bank", () => {
  const text =
    "Dana builds the bank file and uploads it to the bank portal. Nobody checks a change of bank details. The bank rec takes two days. Insurance claims go to the depot.";
  expect(guessFromNotes(notes(text)).industry).toBeNull();
});

test("a lender still reads as financial services", () => {
  const text =
    "The lending team report to APRA. The loan book closes monthly. Lending rates change weekly.";
  expect(guessFromNotes(notes(text)).industry?.value).toBe("Financial Services");
});

test("everyday words don't pick an industry", () => {
  const text =
    "It went well. The form works well and we store it. Put it in the store cupboard, as well as the POS file. Store it well.";
  expect(guessFromNotes(notes(text)).industry).toBeNull();
});
