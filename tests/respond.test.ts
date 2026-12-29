/** Answering a request: nothing missed quietly, nothing made up, and never a client's notes. */
import { afterEach, beforeEach, expect, test } from "bun:test";

import { setOwnKey } from "@/lib/allowance";
import { docxFiles } from "@/lib/docx-write";
import {
  addFiles,
  approve,
  draftable,
  draftAnswers,
  editAnswer,
  parts,
  readRequest,
  respondRun,
  unreadParts,
} from "@/lib/import/respond";
import { responseBook, responseDoc, TO_DO } from "@/lib/import/respond-docs";
import { getSession, resetSession, setSession } from "@/lib/import/session";
import { sheetsToText, type Workbook } from "@/lib/import/workbook";
import { setPartner } from "@/lib/partner";
import { openPath, portfolioStage } from "@/lib/portfolio-stage";
import { hasWork, projectTitle, snapshot } from "@/lib/saved-projects";
import { xlsxFiles } from "@/lib/xlsx-write";
import { fakeAi, files as clientFiles, type Sent } from "./ai";

const realFetch = globalThis.fetch;
const doc = (fileName: string, lines: string[]): Workbook => ({
  fileName,
  kind: "docx",
  sheets: [
    {
      name: fileName.replace(/\..*/, ""),
      kind: "document",
      rows: lines.map((l) => [l]),
      refs: lines.map((_, i) => `¶${i + 1}`),
    },
  ],
});

const request = doc("Tender.docx", [
  "Marrow Shire Council invites tenders for an ERP system.",
  "Tenders close 14 March 2027 at 2 pm.",
  "3.1 Describe how you support payroll in Australia.",
  "3.2 State your hourly rates.",
  "3.3 Pay files reach the bank with no manual handling.",
  "3.4 Provide your insurance certificate.",
  "3.5 Is your service certified to ISO 27001?",
]);
const own = doc("Capability.docx", [
  "Our payroll team of nine supports 40 Australian employers from Geelong.",
  "Bank files are sent straight to the bank by the standard product.",
]);

const item = (ref: string, text: string, more: object = {}) => ({
  ref,
  section: "Part 3",
  text,
  kind: "answer",
  must: false,
  options: [],
  limit: "",
  at: "Tender!¶3",
  ...more,
});
const read = {
  about: {
    buyer: "Marrow Shire Council",
    title: "",
    due: "14 March 2027 at 2 pm",
    questionsDue: "1 February 2027",
    contact: "",
    submit: "",
  },
  rules: [],
  asks: [
    item("3.1", "Describe how you support payroll in Australia.", { must: true }),
    item("3.2", "State your hourly rates.", { kind: "price" }),
    item("3.3", "Pay files reach the bank with no manual handling.", {
      options: ["Standard", "Configured"],
    }),
    item("3.4", "Provide your insurance certificate.", { kind: "document" }),
    item("3.5", "Is your service certified to ISO 27001?"),
    item("3.6", "Explain your approach to change."),
  ],
};
const answers = {
  answers: [
    {
      id: "A1",
      answer: "We support payroll for 40 Australian employers from Geelong.",
      reply: "",
      quotes: [
        {
          quote: "Our payroll team of nine supports 40 Australian employers from Geelong.",
          at: "Capability!¶1",
        },
      ],
      need: "",
    },
    {
      id: "A2",
      answer: "Bank files go straight to the bank.",
      reply: "standard",
      quotes: [
        { quote: "Bank files are sent straight to the bank by the standard product.", at: "x" },
      ],
      need: "",
    },
    {
      id: "A3",
      answer: "Yes, we are certified to ISO 27001.",
      reply: "",
      quotes: [{ quote: "We hold ISO 27001 certification", at: "Capability!¶9" }],
      need: "",
    },
  ],
};
const by = (ref: string) => getSession().response!.asks.find((a) => a.ref === ref)!;

beforeEach(() => {
  resetSession();
  setOwnKey("sk-ant-0123456789abcdefghijklmnop");
});
afterEach(() => {
  setPartner(null);
  setOwnKey(null);
  globalThis.fetch = realFetch;
});

async function drafted() {
  const sent = fakeAi({ "rfx-read": read, "rfx-answer": answers });
  addFiles("request", [request]);
  addFiles("own", [own]);
  await readRequest();
  await draftAnswers();
  return sent;
}

test("the request is listed once, and what isn't in the file is flagged or left out", async () => {
  const sent = fakeAi({ "rfx-read": read });
  addFiles("request", [request]);
  await readRequest();
  const { about, asks } = getSession().response!;
  expect(asks.length).toBe(6);
  expect(about.due).toBe("14 March 2027 at 2 pm");
  expect(about.questionsDue).toBe("");
  expect(by("3.1").check).toBeUndefined();
  expect(by("3.6").check).toBe(true);
  expect(unreadParts(getSession())).toEqual([]);
  await readRequest();
  expect(sent.length).toBe(1);
  // An addendum adds to the list and leaves what is there alone.
  editAnswer(by("3.1").id, { answer: "Typed by hand." });
  addFiles("request", [
    doc("Addendum.docx", ["3.1 Describe how you support payroll in Australia."]),
  ]);
  await readRequest();
  expect(sent.length).toBe(2);
  expect(getSession().response!.asks.length).toBe(6);
  expect(by("3.1").answer).toBe("Typed by hand.");
});

test("a long request is split by row, with every row read once under its own reference", () => {
  const rows = Array.from({ length: 900 }, (_, i) => [`Requirement ${i + 1}`, "x".repeat(200)]);
  const books = [{ file: "Big.xlsx", sheet: { name: "Reqs", rows } }];
  const split = parts(books);
  expect(split.length).toBeGreaterThan(1);
  const all = split.map((p) => {
    const { text, truncated } = sheetsToText(p, 380_000);
    expect(truncated).toBe(false);
    expect(text.length).toBeLessThan(90_000);
    return text;
  });
  const lines = all.join("\n").match(/^A\d+: Requirement \d+/gm)!;
  expect(lines.length).toBe(900);
  for (const l of lines) expect(l).toMatch(/^A(\d+): Requirement \1$/);
});

test("drafts rest on the responder's files; prices and attachments are never drafted", async () => {
  const sent = await drafted();
  const asked = sent.find((x) => x.mode === "rfx-answer")! as Sent & { drawn: string };
  expect(asked.drawn).not.toContain("hourly rates");
  expect(asked.drawn).not.toContain("insurance certificate");
  expect(asked.text).toContain("Geelong");
  expect(asked.text).not.toContain("Marrow Shire");
  expect(by("3.1").status).toBe("drafted");
  expect(by("3.3").reply).toBe("Standard");
  // A claim whose quote isn't in the files is dropped, not shown.
  expect(by("3.5")).toMatchObject({ status: "missing", answer: "", backing: [] });
  expect(by("3.2")).toMatchObject({ status: "missing", answer: "" });
  expect(draftable(getSession()).map((a) => a.ref)).toEqual(["3.5", "3.6"]);
});

test("only approved answers reach the buyer, and an edit needs approving again", async () => {
  await drafted();
  const text = () => JSON.stringify(responseDoc(getSession()));
  expect(text()).not.toContain("40 Australian employers");
  approve(by("3.1").id);
  approve(by("3.2").id);
  expect(by("3.2").status).toBe("missing");
  expect(text()).toContain("40 Australian employers");
  expect(text()).toContain(TO_DO);
  expect(text()).not.toContain("Capability");
  editAnswer(by("3.1").id, { answer: "We support payroll for 41 employers." });
  expect(text()).not.toContain("41 employers");
  const paste = JSON.stringify(responseBook(getSession()).sheets[0]);
  expect(paste).not.toContain("41 employers");
});

test("a client's project is never read for a response", async () => {
  const sent = fakeAi({ "rfx-read": read, "rfx-answer": answers });
  setSession({ workbooks: clientFiles() });
  addFiles("own", [own]);
  addFiles("request", [request]);
  expect(getSession().responseFiles).toBeUndefined();
  setSession({ responseFiles: { request: [request], own: [own] } });
  await readRequest();
  await draftAnswers();
  expect(sent.length).toBe(0);
});

test("a response is saved as its own kind of project, without its files", async () => {
  await drafted();
  const s = getSession();
  expect(hasWork(s)).toBe(true);
  expect(projectTitle(s)).toBe("Response: Marrow Shire Council");
  expect(portfolioStage(s)).toBe("Response");
  expect(openPath(s)).toBe("/app/respond");
  expect(JSON.stringify(snapshot(s))).not.toContain("responseFiles");
  expect(respondRun().working).toBe("");
});

test("a partner's response never names this site", async () => {
  await drafted();
  setPartner({ firm: "Harbour & Co" });
  const { sheets, readme } = responseBook(getSession());
  const text = [...docxFiles(responseDoc(getSession())), ...xlsxFiles(sheets, readme)]
    .map(([, x]) => (typeof x === "string" ? x : ""))
    .join("");
  expect(text).toContain("Harbour");
  expect(text).not.toMatch(/ezrp|easy resource planning/i);
});
