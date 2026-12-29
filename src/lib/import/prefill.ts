/**
 * Answers the project already holds, offered where the same thing is asked
 * again. Nothing is written here: the page shows the answer and where it came
 * from, and a person takes it or types their own.
 */
import { valueStreams } from "./phase2";
import type { Session } from "./session";

export type Prefill = { answer: string; from: string };
export type PrefillField =
  "why-now" | "legacy" | "replaced" | "description" | "organisation" | "role" | "industry" | "size";

const say = (answer: string | undefined, from: string): Prefill | null =>
  answer?.trim() ? { answer: answer.trim(), from } : null;

const list = (items: string[]) =>
  items.length <= 1
    ? (items[0] ?? "")
    : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/** The systems the project says are going, from the details, the files, then the design. */
function replaced(s: Session): Prefill | null {
  const fromFiles = (s.outline?.company?.replacing ?? []).filter(Boolean);
  if (fromFiles.length) return { answer: fromFiles.join(", "), from: "your files" };
  const going = (s.connects?.data?.systems ?? [])
    .filter((x) => x?.name && x.disposition === "retire")
    .map((x) => x.name as string);
  return going.length ? { answer: going.join(", "), from: "the How it connects page" } : null;
}

/** One plain sentence on what the project is for, built only from answers already given. */
function description(s: Session): Prefill | null {
  const vendor = s.intake.vendor?.trim();
  const org = s.intake.organisation?.trim();
  const old = s.intake.more?.["Systems being replaced"]?.trim() || replaced(s)?.answer;
  const streams = valueStreams(s.runs)
    .filter((v) => v !== "Other")
    .slice(0, 3);
  if (!vendor && !old) return null;
  const what =
    old && vendor
      ? `Replace ${old} with ${vendor}`
      : vendor
        ? `Move to ${vendor}`
        : `Replace ${old}`;
  const who = org ? ` at ${org}` : "";
  const where = streams.length ? `, covering ${list(streams).toLowerCase()}` : "";
  return { answer: `${what}${who}${where}`, from: "your project details and maps" };
}

/** What to offer for an empty box, or null when the project holds nothing for it. */
export function prefill(s: Session, field: PrefillField): Prefill | null {
  const more = s.intake.more ?? {};
  const company = s.outline?.company;
  switch (field) {
    case "why-now":
      return say(s.constraints?.legacy, "the limits on your plan");
    case "legacy":
      return say(more["Why now"], "your project details");
    case "replaced":
      return replaced(s);
    case "description":
      return description(s);
    case "organisation":
      return say(company?.organisation, "your files");
    case "role":
      return say(company?.role, "your files");
    case "industry":
      return say(company?.industry, "your files");
    case "size":
      return say(company?.size, "your files");
  }
}
