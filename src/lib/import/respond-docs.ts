/**
 * What a response downloads as: the Word document that goes to the buyer,
 * holding approved answers only, and a working register that stays inside.
 * Branding comes from exportMark() in the writers. Don't name this site here.
 */

import type { Block, Doc } from "@/lib/docx-write";
import { longDate, type Readme, type SheetOut } from "@/lib/xlsx-write";

import type { Ask } from "./respond";
import type { Session } from "./session";

export const TO_DO = "[To be completed]";

export const askStatus: Record<Ask["status"], string> = {
  open: "Not started",
  drafted: "To review",
  missing: "Needs you",
  approved: "Approved",
};

const titleOf = (s: Session) => s.response?.about.title || s.response?.about.buyer || "the request";

export function responseDoc(s: Session, asOf = new Date()): Doc {
  const { about, asks } = s.response!;
  const blocks: Block[] = [];
  let section: string | null = null;
  const lined: Ask[] = [];
  /** Items answered from the buyer's own list of replies read best as one table. */
  const flush = () => {
    if (!lined.length) return;
    blocks.push({
      kind: "table",
      head: ["Ref", "Requirement", "Response", "Comment"],
      widths: [0.9, 3.6, 1.2, 2.6],
      rows: lined.map((a) =>
        a.status === "approved" ? [a.ref, a.text, a.reply, a.answer] : [a.ref, a.text, TO_DO, ""],
      ),
    });
    lined.length = 0;
  };
  for (const a of asks) {
    if (a.section !== section) {
      flush();
      section = a.section;
      blocks.push({ kind: "h1", text: section || "Responses" });
    }
    if (a.options.length) {
      lined.push(a);
      continue;
    }
    flush();
    blocks.push({ kind: "p", ...(a.ref ? { lead: a.ref } : {}), text: a.text, keep: true });
    const said = a.answer.trim() || (a.kind === "document" ? "Attached." : "");
    const paras = a.status === "approved" ? said.split(/\n{2,}/) : [TO_DO];
    blocks.push(...paras.map((text): Block => ({ kind: "p", text: text.trim() })));
  }
  flush();
  return {
    title: `Response to ${titleOf(s)}`,
    sub: [about.buyer && `For ${about.buyer}`, longDate(asOf)].filter(Boolean),
    footer: `Response to ${titleOf(s)}`,
    blocks,
  };
}

export function responseBook(
  s: Session,
  asOf = new Date(),
): { sheets: SheetOut[]; readme: Readme } {
  const { about, asks, rules } = s.response!;
  const count = (st: Ask["status"]) => asks.filter((a) => a.status === st).length;
  return {
    sheets: [
      {
        name: "Answers to paste",
        about: "Approved answers only, in the buyer's order, to copy into their own template.",
        widths: [12, 60, 20, 90],
        rows: [
          ["Ref", "Item", "Response", "Answer"],
          ...asks.map((a) => {
            const ok = a.status === "approved";
            return [a.ref, a.text, ok ? a.reply : "", ok ? a.answer : TO_DO];
          }),
        ],
      },
      {
        name: "Working register",
        about:
          "Every item, its draft, where the draft came from and what is still needed. Internal.",
        widths: [12, 60, 24, 11, 14, 18, 70, 60, 44, 28],
        rows: [
          [
            "Ref",
            "Item",
            "Section",
            "Mandatory",
            "Status",
            "Response",
            "Answer",
            "From your files",
            "Still needed",
            "Where in the request",
          ],
          ...asks.map((a) => [
            a.ref,
            a.text,
            a.section,
            a.must ? "Yes" : "",
            askStatus[a.status],
            a.reply,
            a.answer,
            a.backing.map((b) => `"${b.quote}" (${b.at || b.file})`).join("\n"),
            [a.need, a.check ? "Check the wording against the request." : ""]
              .filter(Boolean)
              .join(" "),
            [a.file, a.at].filter(Boolean).join(": "),
          ]),
        ],
      },
      {
        name: "Conditions",
        about: "Rules the response has to meet, as the request states them.",
        widths: [90, 30, 14],
        rows: [["Condition", "Where", "Met"], ...rules.map((r) => [r.text, r.at, ""])],
      },
    ],
    readme: {
      title: "Response register",
      project: titleOf(s),
      summary:
        "For the bid team only. It shows drafts, their sources and what is still missing, so don't send it to the buyer.",
      stats: [
        ["Buyer", about.buyer || "Not stated"],
        ["Responses due", about.due || "Not stated"],
        ["Items", asks.length],
        ["Approved", count("approved")],
        ["To review", count("drafted")],
        ["Needs you or not started", count("missing") + count("open")],
      ],
      howTo: [
        "Settle everything marked as needing you, mandatory items first.",
        "Check each draft against its source, then approve it.",
        "Compare the list with the request itself before you submit. An item can be missed.",
      ],
      notes: [
        "Drafts repeat what your files say. Check that certifications, insurances and references are still current.",
        `Exported ${longDate(asOf)}.`,
      ],
    },
  };
}
