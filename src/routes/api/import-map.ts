import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { allCountries, allIndustries, allOrgTypes, allSizes } from "@/content/context";
import { jurisdictions } from "@/content/jurisdictions";
import { gotchasJsonSchema, planJsonSchema, scopeJsonSchema } from "@/lib/import/phase2";
import { mapJsonSchema, outlineJsonSchema } from "@/lib/import/process-map";

/**
 * Reads the text of a client's notes and returns either
 *
 * - mode "outline": which processes the notes cover (fast, low effort), or
 * - mode "map": one current-state map for one process, or
 * - mode "org": a first guess at industry, size, type and location from an
 *   organisation's name, so the intake fills itself in (plain JSON, not streamed).
 *
 * Nothing is stored: the request carries the cell text and the answers to the
 * intake questions; the response carries the JSON as it is written.
 *
 * Calls the Messages API over HTTP rather than through the SDK so the
 * dependency set (and bun.lock, which Lovable manages) stays untouched.
 * Needs ANTHROPIC_API_KEY in the project's secrets. User-facing messages never
 * name the model provider.
 *
 * The response is newline-delimited JSON:
 *   {type:"delta", text}      raw JSON text as it streams (the client parses it partially)
 *   {type:"thinking"}         heartbeat while the model is reasoning
 *   {type:"done", stopReason} the end
 *   {type:"error", message}
 */

const MODEL = "claude-sonnet-5-5";

const Context = z
  .object({
    role: z.string().max(200).optional(),
    organisation: z.string().max(200).optional(),
    industry: z.string().max(200).optional(),
    size: z.string().max(200).optional(),
    vendor: z.string().max(200).optional(),
    golive: z.string().max(200).optional(),
    more: z.record(z.string(), z.string().max(2000)).optional(),
  })
  .partial();

const Body = z.object({
  mode: z.enum(["outline", "map", "org", "scope", "gotchas", "plan"]),
  files: z.array(z.string().max(300)).max(20),
  text: z.string().max(160_000),
  context: Context.optional(),
  process: z
    .object({ id: z.string().max(80), name: z.string().max(300), covers: z.string().max(2000) })
    .optional(),
});

const SYSTEM = `You turn an organisation's own working notes into current-state process maps for an ERP programme.

The input is the text of one or more spreadsheets or documents. Every value carries its cell reference (for example "B12: Invoices arrive by email"), under a "### Sheet: <label> (from <file>)" heading. The notes are usually stakeholder interviews, workshop notes or a process inventory written by a finance or operations lead, and they are rarely tidy.

You describe how the work happens TODAY, not how it should happen.

Ground rules:
- Use only what the notes say. Never invent steps, roles, systems, volumes or timings.
- Where the notes leave a hole (who approves, what happens on a mismatch, where a record goes), do not guess: record it as a gap.
- Cite sources as "<sheet label>!<cell>", for example "Interviews!C14", using the label exactly as it appears in the heading.
- Use the organisation's own names for roles, teams and systems.
- Australian English (organise, minimise, cheque). Plain words, no jargon the notes don't use.`;

const OUTLINE_TASK = `List the distinct end-to-end processes these notes describe, the way a practitioner would name them (for example "Supplier invoice without a PO", "Month-end close").

- id: short kebab-case id.
- name: at most 7 words.
- valueStream: the value stream it sits in (Procure to pay, Order to cash, Record to report, Hire to retire, Plan to perform, Asset lifecycle, or another the notes make obvious).
- covers: one sentence on what the notes say about it.
- evidence: where it comes from, for example "Interviews rows 4–31, AP notes rows 2–18".
- enough: true when there is enough to draw a map with at least five steps, false when it is only mentioned in passing.
- title: a short name for the whole set of notes.

Be exhaustive. A practitioner reading these notes must not find a process, variant or activity that is missing from your list. Walk each value stream end to end (for procure to pay: set up supplier, source and contract, raise PO, receive, capture invoice, match and approve, pay, accrue and close) and include every stage and variant the notes touch, such as expense claims, credit cards, overseas payments, refunds, project set-up and funding, capitalisation, journals, bank reconciliation and budgeting. Keep the variants that run differently as their own processes. Mark the ones only mentioned in passing with enough: false rather than leaving them out.

In covers, name every system, tool and team the notes tie to that process (for example a project portfolio tool, a works management system, a bank portal), so none is dropped when it is drawn.

Order the processes by how much the notes say about them, most first. There are often 10 to 20.

- links: how the processes hand off to each other, as arrows between process ids, so a reader can see how they tie together end to end. label: what passes between them, in a few words ("Approved PO", "Invoice ready to pay"). Only hand-offs the notes support or that are plain from the process names; leave it empty if there are none.`;

const MAP_TASK = (p: {
  id: string;
  name: string;
  covers: string;
}) => `Draw the current-state map for one process: "${p.name}" (id "${p.id}"). What the notes say about it: ${p.covers}

The map is read top to bottom in vertical swimlanes, one lane per actor.

Lanes:
- One per role, team, system acting on its own, or external party. name: the organisation's own name. sub: a few words on who that is ("3 FTE, shared services"), or an empty string. kind: role, team, system or external. Short ids unique within the map. Usually 3 to 6 lanes.

Coverage comes first. Every system, tool, team and record the notes connect to this process must appear on the map: as a lane, a step's tag, or in a step's detail. Before you finish, check the notes once more for any system or team tied to this process that you haven't used (a project portfolio tool, a works management system, a sourcing system, a bank portal, a spreadsheet) and add the steps where it is used. If the notes name a system here but don't say what it does, add a gap step saying so. Never return a map with no steps: if the notes say little, draw what they do say and mark the rest as gaps.

Steps, in the order they happen:
- title: verb-led, at most 6 words, no numbering ("Match invoice to purchase order").
- detail: one line, at most 8 words, the most useful fact from the notes ("Manual, in a spreadsheet, about 40 a day"). Empty string if there is nothing more.
- kind: "start" for the trigger, "end" for the outcome, "decision" for a branch (title phrased as a question), "wait" for a hand-off or delay the notes call out, "gap" for something the notes leave open (title says what is unknown, detail says "Gap: still open"), otherwise "task".
- doneBy: "person" when someone does it by hand, "system" when a system does it, "" when unclear.
- tag: the system or tool used ("Excel", "TechOne", "Email"), or "".
- pain: when the notes record a problem, workaround, delay, error or complaint at this step, one sentence on it; otherwise "". severity from the notes' own language, or "" when there is no pain.
- sources (last): the cells the step came from. Every step except gaps needs at least one; gaps cite the cells that raise the question.
- next: where the work goes after this step, as arrows to other step ids. Usually one; a decision has one per branch, labelled ("Yes", "No", "Over $10k"); other labels are "". Include the rework loops the notes describe (an arrow back to an earlier step). Arrows may point to steps you haven't written yet. Every step except end has at least one; every step except start is the target of at least one. End steps have an empty list.
- Short ids unique within the map.

Around the diagram:
- whatThisIs: two sentences on what the map shows.
- howItDiffers: one or two sentences on what makes this organisation's version unusual, from the notes, or "" if nothing stands out.
- howItWorksToday: a short walk-through, one entry per main step (stepId and one or two sentences).
- whereItGoesWrong: the three to five biggest problems, each a short title and one or two sentences.
- changeImpact: one or two sentences on what a new ERP would change for the people in this process.
- whoIsInvolved: one entry per lane: role, where they sit, what they do here.
- systems and records: the systems used and the records that move (invoice, PO, journal).
- notCovered: what is out of scope or not in the notes.
- openQuestions: what someone would need to ask to finish the map, one question each.`;

const orgJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["known", "name", "industry", "size", "orgType", "country", "states", "why"],
  properties: {
    known: { type: "boolean" },
    name: { type: "string" },
    industry: { type: "string", enum: [...allIndustries, ""] },
    size: { type: "string", enum: [...allSizes, ""] },
    orgType: { type: "string", enum: [...allOrgTypes, ""] },
    country: { type: "string", enum: [...allCountries, ""] },
    states: { type: "array", items: { type: "string", enum: jurisdictions.map((j) => j.code) } },
    why: { type: "string" },
  },
} as const;

const ORG_TASK = (
  org: string,
  files: string[],
) => `Someone preparing for an ERP programme typed their organisation's name: "${org}".${
  files.length ? ` Their files are called: ${files.join(", ")}.` : ""
}

Say what you know about this organisation so their intake form can fill itself in.
- known: true only if you recognise this specific organisation. If the name is ambiguous, made up or you are unsure, false, and leave every other field empty.
- name: its proper name as it is usually written, or "".
- industry, size (people employed), orgType, country: the closest option, or "" when you don't know.
- states: for an Australian organisation, the states and territories it operates in; otherwise empty.
- why: one short line saying what it is ("Melbourne's eastern water retailer, owned by the Victorian Government"), or "".
Never guess to fill a field.`;

const PHASE_SYSTEM = `You help an organisation move from current-state process maps to an ERP scope, the known trouble spots for their chosen system, and a delivery plan they run themselves.

The input is their current-state maps, already drawn from their own notes. Steps are numbered as the maps show them ("Step 4"), and gaps (things the notes don't say) are "G1", "G2". Every line you write must trace to a step, a pain point or a gap on a named map: cite the map id and the step numbers exactly as given. Never invent facts about the organisation. Where something isn't known, say what to ask, not what the answer is.

Australian English (organise, minimise, programme). Plain words. Short sentences.`;

const SCOPE_TASK = `Work out the scope these maps pull in.

- title: a short name for the programme, from the maps ("Finance systems renewal").
- modules: the ERP modules the maps need, named the way a practitioner would (Purchasing, Payables, Supplier management, General ledger, Cash management, Fixed assets, Expenses, Receivables, Billing, Projects, Payroll, Budgeting). id short kebab-case. why: one line on which maps pull it in. Usually 3 to 9.
- lines: the scope lines. Each is a capability the new system must provide, written as an outcome ("Payment files reach the bank with no manual file handling"), at most 14 words. module: a module id above. map: the map id it comes from. steps: the step numbers or gap ids it covers ("4", "5", "G1"). fit: a first-pass judgement from general ERP knowledge, not vendor-specific: "standard" when modern ERPs do this out of the box, "configure" when it needs rules or set-up, "gap" when it usually needs an extension, a third-party product or a process change, "validate" when the maps leave it open (gaps) so it can't be judged yet. todo: one short line on what to do about it, or "" when it fits as standard. Cover every step with a pain point and every gap. Usually 4 to 10 lines per module.
- outside: what the maps touch but the programme probably leaves alone ("stays": a system that stays, with its interface) or hasn't decided ("undecided": a value stream with no map yet). Up to 4.`;

const GOTCHAS_TASK = (vendor: string) => `${
  vendor && !/not chosen|another/i.test(vendor)
    ? `They are heading to ${vendor}. List the places where the way they work today, as the maps show it, tends to collide with how ${vendor} usually works.`
    : `They haven't chosen a system. List the places where the way they work today, as the maps show it, tends to collide with how modern cloud ERPs usually work, as questions to put to every vendor.`
}

This is general advice, not a statement of fact about the product: phrase it as what is typical or common, never as a guarantee. Only include what you are confident is broadly true.

- vendor: the system named, or "Vendor-neutral".
- gotchas: 5 to 10, most important first. kind: "decide" (a design decision to make before design starts), "pilot" (prove it with their own data early), "validate" (the maps leave it open), "know" (good to know, plan for it). title: at most 12 words. body: two or three sentences that start from what their map shows today, then what typically happens in the system. ask: the one question to put to their implementer. map and steps: where it lands on their maps (step numbers or gap ids). planAs: how it should enter the plan. source: the kind of public source to check it against, named ("${vendor || "Vendor"} documentation: approval management", "Australian Payments Network: BECS direct entry"). search: a web search query that would find that source.`;

const PLAN_TASK = (
  golive: string,
) => `Turn the scope and gotchas into a delivery plan across five gates: 1 Mobilise, 2 Design signed off, 3 Built and tested, 4 Ready to cut over, 5 Benefits owned.${
  golive ? ` Planned go-live: ${golive}.` : ""
}

- name: the programme name.
- tasks: 30 to 60 tasks across the gates and the six workstreams (Process and design, Data, Integrations, Testing, Change and training, Cutover). Each is a deliverable or a decision, verb-led, at most 12 words ("Agree approval rules for invoices with no purchase order"). gate: 1 to 5. owner: a role, never a person's name ("Financial controller", "AP team leader", "Implementation partner"), using the roles on the maps where they fit. kind: "decision" for a choice someone must make, "test" for a test, else "task". from: where it comes from, short ("Payables · Steps 4–7", "Gotcha: bank files", "Gap G1", "Gate 2"). Every gap and every gotcha becomes at least one task. Include revalidating the current-state maps in gate 1 or 2, design sign-off per area in gate 2, test cycles in gate 3, cutover rehearsal and go/no-go in gate 4, and benefits ownership and hypercare in gate 5.
- risks: 4 to 8, from the pain points, gaps and gotchas. level, owner (a role), from, mitigation (one line).
- thread: follow the most important pain point forward to go-live, so a reader sees how one sentence in an interview turns into a cutover check. source: the map and step it starts from. steps: exactly five, labelled "Pain point", "Requirement", "Design", "Test", "Cutover", each with a short ref (the step, a scope line id, a task id) and one line of text.`;

type Line =
  | { type: "delta"; text: string }
  | { type: "thinking" }
  | { type: "done"; stopReason: string | null; usage: unknown }
  | { type: "error"; message: string };

function describeContext(c: z.infer<typeof Context> | undefined, files: string[]): string {
  const lines: string[] = [];
  if (files.length) lines.push(`Files: ${files.join(", ")}`);
  if (!c) return lines.join("\n");
  const add = (label: string, v?: string) => v?.trim() && lines.push(`${label}: ${v.trim()}`);
  add("Person uploading", c.role);
  add("Organisation", c.organisation);
  add("Industry", c.industry);
  add("Size", c.size);
  add("ERP vendor chosen", c.vendor);
  add("Planned go-live", c.golive);
  for (const [k, v] of Object.entries(c.more ?? {})) add(k, v);
  return lines.join("\n");
}

export const Route = createFileRoute("/api/import-map")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          return await handle(request);
        } catch (err) {
          // Say what went wrong rather than a bare 500, so it can be fixed.
          console.error("import-map crashed", err);
          const detail = err instanceof Error ? err.message : String(err);
          return Response.json(
            { message: `Something broke on our side: ${detail.slice(0, 200)}` },
            { status: 500 },
          );
        }
      },
    },
  },
});

async function handle(request: Request): Promise<Response> {
  const key = process.env["ANTHROPIC_API_KEY"];
  if (!key) {
    return Response.json(
      {
        message: "Mapping isn't switched on yet: the AI key is missing from the site's settings.",
      },
      { status: 503 },
    );
  }
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ message: "That request didn't include any notes." }, { status: 400 });
  }
  const { mode, files, text, context, process: proc } = parsed.data;
  if (mode === "org") return lookupOrg(key, context?.organisation ?? "", files);
  if (!text.trim()) {
    return Response.json({ message: "That request didn't include any notes." }, { status: 400 });
  }
  if (mode === "map" && !proc) {
    return Response.json({ message: "Pick a process to map." }, { status: 400 });
  }

  const about = describeContext(context, files);
  // The notes block is identical across the outline call and every map
  // call, so it is cached once and reused.
  const content = [
    {
      type: "text",
      text: `${about ? `${about}\n\n` : ""}<notes>\n${text}\n</notes>`,
      cache_control: { type: "ephemeral" },
    },
    { type: "text", text: mode === "outline" ? OUTLINE_TASK : MAP_TASK(proc!) },
  ];
  const phase = mode === "scope" || mode === "gotchas" || mode === "plan";
  const phaseContent = [
    {
      type: "text",
      text: `${about ? `${about}\n\n` : ""}<maps>\n${text}\n</maps>`,
    },
    {
      type: "text",
      text:
        mode === "scope"
          ? SCOPE_TASK
          : mode === "gotchas"
            ? GOTCHAS_TASK(context?.vendor ?? "")
            : PLAN_TASK(context?.golive ?? ""),
    },
  ];
  const schema =
    mode === "outline"
      ? outlineJsonSchema
      : mode === "scope"
        ? scopeJsonSchema
        : mode === "gotchas"
          ? gotchasJsonSchema
          : mode === "plan"
            ? planJsonSchema
            : mapJsonSchema;

  const upstream = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: mode === "outline" ? 10000 : 24000,
      stream: true,
      system: phase ? PHASE_SYSTEM : SYSTEM,
      messages: [{ role: "user", content: phase ? phaseContent : content }],
      output_config: {
        effort: mode === "outline" ? "low" : "medium",
        format: { type: "json_schema", schema },
      },
    }),
  });

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "");
    console.error("import-map upstream error", upstream.status, detail.slice(0, 500));
    const message =
      upstream.status === 401
        ? "The AI key was rejected. Check the site's settings."
        : upstream.status === 429 || upstream.status === 529
          ? "Our AI is busy right now. Try again in a minute."
          : `We couldn't read this one (error ${upstream.status}).`;
    return Response.json({ message }, { status: 502 });
  }

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (line: Line) => controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
      let pending = "";
      let lastFlush = 0;
      let lastBeat = 0;
      let stopReason: string | null = null;
      let usage: unknown = null;
      const flush = (force = false) => {
        if (pending && (force || Date.now() - lastFlush > 120)) {
          send({ type: "delta", text: pending });
          pending = "";
          lastFlush = Date.now();
        }
      };
      try {
        const reader = upstream.body!.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += value;
          let cut: number;
          while ((cut = buffer.indexOf("\n\n")) >= 0) {
            const event = buffer.slice(0, cut);
            buffer = buffer.slice(cut + 2);
            const data = event
              .split("\n")
              .filter((l) => l.startsWith("data:"))
              .map((l) => l.slice(5).trim())
              .join("");
            if (!data) continue;
            const e = JSON.parse(data) as {
              type: string;
              delta?: { type?: string; text?: string; stop_reason?: string };
              usage?: unknown;
              error?: { message?: string };
            };
            if (e.type === "content_block_delta" && e.delta?.type === "text_delta") {
              pending += e.delta.text ?? "";
            } else if (e.type === "message_delta") {
              stopReason = e.delta?.stop_reason ?? stopReason;
              usage = e.usage ?? usage;
            } else if (e.type === "error") {
              throw new Error(e.error?.message ?? "The AI stopped with an error.");
            } else if (Date.now() - lastBeat > 1500) {
              lastBeat = Date.now();
              send({ type: "thinking" });
            }
            flush();
          }
        }
        flush(true);
        if (stopReason === "refusal") throw new Error("We couldn't map this file.");
        if (stopReason === "max_tokens") {
          throw new Error("This map came out too large. Try fewer files or a narrower process.");
        }
        send({ type: "done", stopReason, usage });
      } catch (err) {
        console.error("import-map failed", err);
        flush(true);
        send({
          type: "error",
          message: err instanceof Error ? err.message : "Something went wrong.",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(body, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

/** A quick, non-streamed guess at the rest of the intake from the organisation's name. */
async function lookupOrg(key: string, org: string, files: string[]): Promise<Response> {
  if (org.trim().length < 3) return Response.json({ known: false });
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1000,
      messages: [{ role: "user", content: ORG_TASK(org.trim().slice(0, 200), files) }],
      output_config: { effort: "low", format: { type: "json_schema", schema: orgJsonSchema } },
    }),
  });
  if (!res.ok) {
    console.error("org lookup error", res.status, (await res.text().catch(() => "")).slice(0, 300));
    return Response.json({ known: false });
  }
  const data = (await res.json()) as { content?: { type: string; text?: string }[] };
  const out = data.content?.find((c) => c.type === "text")?.text ?? "";
  try {
    return Response.json(JSON.parse(out), { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ known: false });
  }
}
