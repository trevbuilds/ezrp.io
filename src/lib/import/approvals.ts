/**
 * The pieces of a project somebody can put their name to, and where each
 * stands. A decision is recorded against a fingerprint of the content, so work
 * that has changed since shows as needing another look.
 */
import { signedBy, type Approval } from "@/lib/sharing";
import { docControl } from "./doc-control";
import { type Book } from "./books";
import { caseSums, caseLines, valued } from "./business-case";
import { futureMaps } from "./future-map";
import { paperOf } from "./papers";
import { PAPER_KEYS, PAPERS } from "./paper-spec";
import { tracedRequirements } from "./requirements";
import type { Session } from "./session";
import { hash } from "./versions";

export type Approvable = { item: string; title: string; group: string; to: string; print: string };

/** Keys that say who looked at a thing, not what it is. */
const ASIDE = new Set(["agreed", "history", "madeAt", "inputs", "basis"]);

/** The same text for the same content, whatever order a database gave the keys back in. */
export function steady(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(steady).join()}]`;
  if (!v || typeof v !== "object") return JSON.stringify(v) ?? "null";
  return `{${Object.entries(v as Record<string, unknown>)
    .filter(([k, x]) => x !== undefined && !ASIDE.has(k))
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, x]) => `${JSON.stringify(k)}:${steady(x)}`)
    .join()}}`;
}

/** Everything that exists in the project now and can be approved. */
export function approvables(s: Session): Approvable[] {
  const many = (s.scenarios?.length ?? 0) > 1;
  const open = s.scenarios?.find((x) => x.id === s.activeScenarioId) ?? s.scenarios?.[0];
  // The same scope in two futures is two things to agree.
  const here = open ? `${open.id}:` : "";
  const note = many && open ? ` (${open.name})` : "";
  const out: Approvable[] = [];
  const add = (group: string, item: string, title: string, to: string, content: unknown) =>
    out.push({ group, item, title, to, print: hash(steady(content)) });

  for (const r of s.runs)
    if (r.status === "done")
      add("Current state maps", `map:${r.id}`, r.map.name ?? r.name, "/app/map", r.map);
  for (const f of futureMaps(s))
    add(
      "Future state maps",
      `${here}future:${f.run.id}`,
      `${f.run.map.name ?? f.run.name}${note}`,
      "/app/design?tab=fs",
      f.data,
    );
  const requirements = tracedRequirements(s).filter((r) => r.status !== "out");
  if (s.scope.data || s.runs.some((r) => r.status === "done"))
    if (requirements.length)
      add(
        "Scope and design",
        `${here}requirements`,
        `Requirements${note}`,
        "/app/requirements",
        requirements.map((r) => [r.id, r.statement, r.priority]),
      );
  if (s.scope.data)
    add("Scope and design", `${here}scope`, `Scope statement${note}`, "/app/scope", [
      s.scope.data,
      s.modulesOut ?? [],
    ]);
  if (Object.keys(s.decisionChoice ?? {}).length)
    add(
      "Scope and design",
      `${here}decisions`,
      `Design decisions${note}`,
      "/app/design",
      s.decisionChoice,
    );
  if (s.connects.data)
    add(
      "Scope and design",
      `${here}connects`,
      `Systems and integrations${note}`,
      "/app/design",
      s.connects.data,
    );
  for (const key of PAPER_KEYS) {
    // Logs are never finished, so there is no moment to approve one.
    if (key === "issues" || key === "defects") continue;
    const data = paperOf(s, key).data;
    if (data)
      add(
        key === "access" || key === "config" ? "Scope and design" : "Plan and delivery",
        `${here}paper:${key}`,
        `${PAPERS[key].title}${note}`,
        `/app/${key}`,
        data,
      );
  }
  if (s.plan.data) add("Plan and delivery", `${here}plan`, `Plan${note}`, "/app/plan", s.plan.data);
  if (s.tests.data)
    add("Plan and delivery", `${here}tests`, `Test scenarios${note}`, "/app/tests", s.tests.data);
  const lines = caseLines(s).filter((l) => !l.gone && valued(l));
  if (lines.length)
    add("Plan and delivery", `${here}case`, `Business case${note}`, "/app/business-case", [
      lines,
      caseSums(s),
      s.bizCase?.recommendation ?? "",
    ]);
  return out;
}

export type Standing = "none" | "approved" | "declined" | "changed";
export const standingLabel: Record<Standing, string> = {
  none: "Not decided",
  approved: "Approved",
  declined: "Declined",
  changed: "Changed since decided",
};

/** Each person's latest word on one item, newest first. */
export function latestWords(item: string, all: Approval[]): Approval[] {
  const seen = new Set<string>();
  return [...all]
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .filter((a) => {
      if (a.item !== item) return false;
      const who = a.email ?? a.id;
      return !seen.has(who) && !!seen.add(who);
    });
}

/** One "declined" on the work as it stands outweighs any number approving it. */
export function standing(x: Approvable, all: Approval[]): Standing {
  const words = latestWords(x.item, all);
  if (!words.length) return "none";
  const now = words.filter((a) => a.fingerprint === x.print);
  if (now.some((a) => a.decision === "declined")) return "declined";
  return now.length ? "approved" : "changed";
}

/** The approvals as a workbook: where each piece stands, and every decision made. */
export function approvalsBook(s: Session, all: Approval[]): Book {
  const items = approvables(s);
  const when = (iso: string) => new Date(iso).toLocaleString("en-AU");
  const states = items.map((x) => standing(x, all));
  return {
    sheets: [
      {
        name: "Where it stands",
        about: "Each piece of the project and whether it is approved as it is now",
        columns: [
          ["Group", "The part of the project it belongs to."],
          ["Item", "What was put up for approval."],
          ["Status", "Changed since decided means the content is not what was approved."],
          ["Latest decision by", "The signed-in account that decided, and when."],
        ],
        widths: [24, 50, 24, 60],
        rows: [
          ["Group", "Item", "Status", "Latest decision by"],
          ...items.map((x, i) => {
            const last = latestWords(x.item, all)[0];
            return [
              x.group,
              x.title,
              standingLabel[states[i]!],
              last ? `${signedBy(last)}, ${when(last.at)}` : "",
            ];
          }),
        ],
      },
      {
        name: "Every decision",
        about: "Every decision recorded, newest first, including ones since replaced",
        columns: [
          ["When", "The time on our server."],
          ["Item", "What was decided on, as it was named then."],
          ["Decision", "Approved or declined."],
          ["By", "The signed-in account."],
          ["Note", "What they wrote with it."],
        ],
        widths: [24, 50, 14, 46, 60],
        rows: [
          ["When", "Item", "Decision", "By", "Note"],
          ...all.map((a) => [
            when(a.at),
            a.title,
            a.decision === "approved" ? "Approved" : "Declined",
            signedBy(a),
            a.note ?? "",
          ]),
        ],
      },
    ],
    readme: {
      title: "Approvals",
      project: s.intake.organisation || "",
      control: docControl(s),
      summary:
        "Who approved or declined each piece of the project, when, and whether it has changed since.",
      stats: [
        ["Pieces to approve", items.length],
        ["Approved as they stand", states.filter((x) => x === "approved").length],
        ["Declined", states.filter((x) => x === "declined").length],
        ["Changed since decided", states.filter((x) => x === "changed").length],
      ],
      howTo: [
        "Read Where it stands for what still needs a decision.",
        "Read Every decision for the full history, including notes.",
      ],
      notes: [
        "The name, the account and the time are recorded by our server from the sign-in, not typed.",
        "A decision can't be edited or removed in the product. A later one by the same person replaces it here.",
        "This is a record of agreement inside the project team. It is not an electronic signature service.",
      ],
    },
  };
}
