import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { costUsd, resolveModel } from "@/lib/ai-model";
import { cleanEdits, kindsFor, STEPS, stepLabel, type Step } from "@/lib/import/step-chat-spec";

/**
 * Reads what someone typed into the chat on a step and works out what they
 * want: an answer, a fact kept as context, named changes to the step's own
 * data, or the step made again. On the Map step it can also take sources or
 * maps out, move maps into a project of their own, or redraw maps. The page
 * shows the proposal and only acts once the person says yes.
 *
 * Nothing is stored. The request carries the message plus the step's data as
 * text and the ids in it; the response is one small JSON object, and only
 * names ids the request sent.
 */

const Body = z.object({
  message: z.string().min(1).max(2000),
  step: z.enum(STEPS).default("map"),
  /** The step's data as text, with ids. */
  context: z.string().max(24000).default(""),
  /** The ids in it, as "kind:id". */
  ids: z.array(z.string().max(200)).max(800).default([]),
  organisation: z.string().max(200).optional(),
  project: z.string().max(200).optional(),
  sources: z.array(z.string().max(300)).max(60),
  maps: z
    .array(
      z.object({
        id: z.string().max(80),
        name: z.string().max(300),
        valueStream: z.string().max(120).optional(),
        sources: z.array(z.string().max(300)).max(30),
      }),
    )
    .max(60),
});

const MAP_ACTIONS = ["note", "remove_sources", "remove_maps", "split", "redraw"] as const;
const STEP_ACTIONS = ["answer", "note", "edit", "regenerate"] as const;
const ACTIONS = [...new Set([...STEP_ACTIONS, ...MAP_ACTIONS])] as const;
export type SteerAction = (typeof ACTIONS)[number];

const str = { type: "string" } as const;
const schema = (step: Step) => ({
  type: "object",
  additionalProperties: false,
  required: ["action", "sources", "maps", "newProject", "edits", "stream", "reply"],
  properties: {
    action: {
      type: "string",
      enum: step === "map" ? [...MAP_ACTIONS, "answer", "edit"] : [...STEP_ACTIONS],
    },
    sources: { type: "array", items: str },
    maps: { type: "array", items: str },
    newProject: str,
    edits: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["op", "kind", "id", "fields"],
        properties: {
          op: { type: "string", enum: ["set", "add", "remove"] },
          kind: str,
          id: str,
          fields: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["name", "value"],
              properties: { name: str, value: str },
            },
          },
        },
      },
    },
    stream: str,
    reply: str,
  },
});

const STEP_TASK = (
  b: z.infer<typeof Body>,
) => `You help someone run an ERP programme on a website. They are on the "${stepLabel[b.step]}" step and typed a message into its chat. Work out what they want.

The project${b.project ? ` is called "${b.project}"` : ""}${b.organisation ? ` and is for ${b.organisation}` : ""}.

What this step holds now (ids are in the first column):
<step>
${b.context || "(nothing yet)"}
</step>

Their message:
<message>
${b.message}
</message>

Choose one action:
- "answer": they are asking a question about this step, the project or how to do something. Answer it in reply from what the step holds, plainly, in up to six short sentences. Change nothing.
- "edit": they want specific items changed, added or taken out (for example "mark the data migration task done", "make payroll out of scope", "Sam owns the AP risk", "move the UAT task to gate 3", "add a task to train the AP team"). List each change in edits. Use only these kinds, fields and values:
${kindsFor(b.step)}
  For "set" and "remove", id must be an id from the step above (the constraint ids are date, blackout, team, budget, legacy, other; the project id is "project"). For "add", id is "new" and fields carry the new item (for a scope line: text, module id, fit; for a task: title, gate, workstream; for a risk: title, level, mitigation). Taking something out of scope usually means removing its scope line and adding it under outside with kind "stays" and a short note. A finished task is status "Done". Dates are yyyy-mm-dd.
- "regenerate": they want this step worked out again with new information or a different approach that is too broad to list as edits (for example "we're keeping the old payroll system, redo the plan around that"). For the future-state step, put the value stream in stream when they mean one blueprint, or leave it "" for the systems and integrations.
- "note": they are adding a fact or context, not asking for a change now. It is kept as context the next time any step is made.

Only name ids that appear above. Leave edits empty unless the action is "edit". Leave sources, maps and newProject empty, and stream "" unless it applies.

reply: for "answer", the answer. Otherwise one or two plain sentences saying what will happen once they confirm (or, for a note, that it is kept as context), naming the items affected. Australian English. Never mention AI, models or prompts.`;

const TASK = (
  b: z.infer<typeof Body>,
) => `You help someone steer an ERP mapping project on a website. They typed a message into the "Did we miss anything?" box under their current-state process maps. Work out what they want done.

The project${b.project ? ` is called "${b.project}"` : ""}${b.organisation ? ` and is for ${b.organisation}` : ""}.

Sources in the project (files they dropped, or source labels the maps cite):
${b.sources.length ? b.sources.map((s) => `- ${s}`).join("\n") : "- (none loaded in this tab)"}

Maps (id | name | value stream | sources each map cites):
${b.maps.map((m) => `- ${m.id} | ${m.name} | ${m.valueStream ?? ""} | ${m.sources.join(", ")}`).join("\n")}

Their message:
<message>
${b.message}
</message>

Choose one action:
- "note": they are adding facts, answering a question, or correcting detail. It is kept as context for the next redraw. Use this whenever the message is not clearly an instruction to change the project.
- "remove_sources": they want files or sources taken out (for example "remove the safety files"). List them in sources, using the names exactly as listed above. Every map step that only those sources support is taken out.
- "remove_maps": they want whole maps taken out. List the map ids in maps.
- "split": they say two projects or topics got mixed up and want them separated (for example "we've mixed up finance and safety"). List the ids of the maps that belong to the OTHER project (usually the one that isn't ERP or isn't what most of the project is about) in maps, list the sources only they cite in sources, and give that other project a short name in newProject (for example "Safety incident management").
- "redraw": they want named maps drawn again. List the map ids in maps.
- "answer": they are asking a question about the maps or the project. Answer it in reply, plainly, in up to six short sentences. Change nothing.
- "edit": they want the project's name, description, sponsor or phase changed. List it in edits as { op "set", kind "project", id "project", fields [{ name, value }] } with fields from: name, description, sponsor, phase.

Only list names and ids that appear above. Leave lists empty, edits empty, and newProject and stream "" when they don't apply.

reply: one or two plain sentences to show them, saying what you will do once they confirm (or, for a note, that it is kept as context). Name the maps or sources affected. Australian English. Never mention AI, models or prompts.`;

export const Route = createFileRoute("/api/steer")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          return await handle(request);
        } catch (err) {
          console.error("steer crashed", err);
          return Response.json(
            { message: "Something broke on our side. Try again in a moment." },
            { status: 500 },
          );
        }
      },
    },
  },
});

async function handle(request: Request): Promise<Response> {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ message: "That message couldn't be read." }, { status: 400 });
  }
  const { spendAllowance, recordSpend } = await import("@/lib/allowance.server");
  const allowed = await spendAllowance(request, "chat");
  if (!allowed.ok) return allowed.response;
  const key = allowed.key;
  if (!key) {
    return Response.json({ message: "This isn't switched on yet." }, { status: 503 });
  }
  const model = await resolveModel("chat", { userId: allowed.userId, message: parsed.data.message });

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 4000,
      messages: [
        {
          role: "user",
          content: parsed.data.step === "map" ? TASK(parsed.data) : STEP_TASK(parsed.data),
        },
      ],
      output_config: {
        effort: "low",
        format: { type: "json_schema", schema: schema(parsed.data.step) },
      },
    }),
  });
  if (!res.ok) {
    console.error("steer error", res.status, (await res.text().catch(() => "")).slice(0, 300));
    return Response.json({ message: "Couldn't read that just now. Try again." }, { status: 502 });
  }
  const data = (await res.json()) as {
    content?: { type: string; text?: string }[];
    usage?: Parameters<typeof costUsd>[1];
  };
  await recordSpend(allowed.meter, "chat", costUsd(model, data.usage ?? null), {
    model,
    usage: data.usage ?? null,
  }).catch(() => {});
  const out = data.content?.find((c) => c.type === "text")?.text ?? "";
  try {
    const steer = JSON.parse(out) as Record<string, unknown>;
    // Keep only names and ids the project actually has.
    const sources = new Set(parsed.data.sources.concat(parsed.data.maps.flatMap((m) => m.sources)));
    const maps = new Set(parsed.data.maps.map((m) => m.id));
    const list = (v: unknown, ok: Set<string>) =>
      Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && ok.has(x)) : [];
    const step = parsed.data.step;
    const ids = new Set(parsed.data.ids.concat("project:project"));
    const edits = cleanEdits(step, steer["edits"], ids);
    let action = ACTIONS.includes(steer["action"] as SteerAction)
      ? (steer["action"] as SteerAction)
      : "note";
    // A change with nothing valid left to change is kept as a note instead.
    if (action === "edit" && !edits.length) action = "note";
    return Response.json(
      {
        action,
        sources: step === "map" ? list(steer["sources"], sources) : [],
        maps: step === "map" ? list(steer["maps"], maps) : [],
        newProject:
          typeof steer["newProject"] === "string" ? steer["newProject"].slice(0, 160) : "",
        edits: action === "edit" ? edits : [],
        stream: typeof steer["stream"] === "string" ? steer["stream"].slice(0, 160) : "",
        reply: typeof steer["reply"] === "string" ? steer["reply"].slice(0, 1500) : "",
      },
      { headers: { "cache-control": "no-store" } },
    );
  } catch {
    return Response.json({
      action: "note",
      sources: [],
      maps: [],
      newProject: "",
      edits: [],
      stream: "",
      reply: "",
    });
  }
}
