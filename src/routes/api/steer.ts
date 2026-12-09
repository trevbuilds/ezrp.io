import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { costUsd, resolveModel } from "@/lib/ai-model";

/**
 * Reads what someone typed into "Did we miss anything?" and works out what
 * they want done to the project: keep it as context, take sources or maps
 * out, move maps into a project of their own, or redraw maps. The page shows
 * the proposal and only acts once the person says yes.
 *
 * Nothing is stored. The request carries the message plus the names of the
 * project's sources and maps; the response is one small JSON object.
 */

const Body = z.object({
  message: z.string().min(1).max(2000),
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

const ACTIONS = ["note", "remove_sources", "remove_maps", "split", "redraw"] as const;
export type SteerAction = (typeof ACTIONS)[number];

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["action", "sources", "maps", "newProject", "reply"],
  properties: {
    action: { type: "string", enum: [...ACTIONS] },
    sources: { type: "array", items: { type: "string" } },
    maps: { type: "array", items: { type: "string" } },
    newProject: { type: "string" },
    reply: { type: "string" },
  },
} as const;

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

Only list names and ids that appear above. Leave lists empty and newProject "" when they don't apply.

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
  const model = await resolveModel("chat", { userId: allowed.userId });

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 1500,
      messages: [{ role: "user", content: TASK(parsed.data) }],
      output_config: { effort: "low", format: { type: "json_schema", schema } },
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
    return Response.json(
      {
        action: ACTIONS.includes(steer["action"] as SteerAction) ? steer["action"] : "note",
        sources: list(steer["sources"], sources),
        maps: list(steer["maps"], maps),
        newProject:
          typeof steer["newProject"] === "string" ? steer["newProject"].slice(0, 160) : "",
        reply: typeof steer["reply"] === "string" ? steer["reply"].slice(0, 600) : "",
      },
      { headers: { "cache-control": "no-store" } },
    );
  } catch {
    return Response.json({ action: "note", sources: [], maps: [], newProject: "", reply: "" });
  }
}
