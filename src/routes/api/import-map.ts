import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { normaliseMap, ProcessMapSchema, processMapJsonSchema } from "@/lib/import/process-map";

/**
 * Turns the text of a client's spreadsheet into a current-state process map
 * with Claude. Nothing is stored: the request carries the cell text, the
 * response carries the map, and both are gone when the request ends.
 *
 * Calls the Messages API over HTTP rather than through the SDK so the
 * dependency set (and bun.lock, which Lovable manages) stays untouched.
 * Needs ANTHROPIC_API_KEY in the project's secrets.
 *
 * The response is newline-delimited JSON: progress lines while the model
 * works (so long runs don't look dead or hit an idle timeout), then one
 * result or error line.
 */

const MODEL = "claude-sonnet-5-5";

const Body = z.object({
  fileName: z.string().max(300),
  text: z.string().min(1).max(160_000),
  focus: z.string().max(2000).optional(),
});

const SYSTEM = `You turn a client's own working notes into current-state process maps for an ERP programme.

The input is the text of one or more spreadsheet sheets. Every value carries its cell reference (for example "B12: Invoices arrive by email"), under a "### Sheet: <name>" heading. The notes are usually stakeholder interviews, workshop notes or a process inventory, written by a finance or operations lead, and they are rarely tidy.

Produce a map of how the work happens TODAY, not how it should happen.

Rules:
- Use only what the notes say. Never invent steps, roles, systems, volumes or timings. When the order of two steps or who does a step is unclear, make the most reasonable reading and add an open question that names the doubt.
- Group the work into processes a practitioner would recognise (for example "Procure to pay: supplier invoice processing", "Record to report: month-end close"). One process per distinct flow; don't split a flow into tiny processes or merge unrelated ones.
- Lanes are who or what does the work: a role ("AP officer"), a team ("Finance shared services"), a system acting on its own ("Bank portal"), or an external party ("Supplier"). Use the client's own names. Give lanes short ids unique within the process.
- Steps: one verb-led action each, at most 8 words ("Match invoice to purchase order"). Use kind "start" for the trigger, "end" for the outcome, "decision" for a yes/no or branch (phrase it as a question), "wait" for a hand-off or delay the notes call out, otherwise "task". Put the system used in "system" (empty string if none is named), and any detail worth keeping in "note" (empty string if none). Give steps short ids unique within the process.
- sources: the cell references the step or pain point came from, written as "<sheet name>!<cell>", for example "Interviews!C14". Every step that comes from the notes needs at least one.
- Flows connect steps in order. Label decision branches ("Yes", "No", "Over $10k") and leave other labels as empty strings. Include rework loops the notes describe.
- Pain points: problems, workarounds, manual effort, delays, errors, risks or complaints the notes record. Link each to the step it affects (stepId, or empty string if it is about the process as a whole) and rate severity from the notes' own language.
- openQuestions: what a consultant would need to ask the client to finish the map.
- title: a short name for the whole map. summary: two or three plain sentences on what the notes cover and the biggest issues.
- Australian English (organise, minimise, cheque).`;

type Line =
  | { type: "progress"; chars: number }
  | { type: "result"; map: unknown; usage: unknown; truncatedInput?: boolean }
  | { type: "error"; message: string };

export const Route = createFileRoute("/api/import-map")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env["ANTHROPIC_API_KEY"];
        if (!key) {
          return Response.json(
            {
              message:
                "The importer isn't switched on yet: ANTHROPIC_API_KEY is missing from the project's secrets.",
            },
            { status: 503 },
          );
        }
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) {
          return Response.json(
            { message: "That request didn't include any sheet text." },
            { status: 400 },
          );
        }
        const { fileName, text, focus } = parsed.data;

        const prompt = [
          `File: ${fileName}`,
          focus?.trim() ? `What the user wants from it: ${focus.trim()}` : "",
          "",
          text,
        ]
          .filter((l) => l !== "")
          .join("\n");

        const upstream = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": key,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model: MODEL,
            max_tokens: 32000,
            stream: true,
            system: SYSTEM,
            messages: [{ role: "user", content: prompt }],
            output_config: {
              effort: "medium",
              format: { type: "json_schema", schema: processMapJsonSchema },
            },
          }),
        });

        if (!upstream.ok || !upstream.body) {
          const detail = await upstream.text().catch(() => "");
          console.error("import-map upstream error", upstream.status, detail.slice(0, 500));
          const message =
            upstream.status === 401
              ? "The Claude API key was rejected. Check ANTHROPIC_API_KEY."
              : upstream.status === 429 || upstream.status === 529
                ? "Claude is busy right now. Try again in a minute."
                : `Claude couldn't read this one (error ${upstream.status}).`;
          return Response.json({ message }, { status: 502 });
        }

        const encoder = new TextEncoder();
        const body = new ReadableStream<Uint8Array>({
          async start(controller) {
            const send = (line: Line) =>
              controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
            let json = "";
            let stopReason: string | null = null;
            let usage: unknown = null;
            let lastProgress = 0;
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
                    json += e.delta.text ?? "";
                  } else if (e.type === "message_delta") {
                    stopReason = e.delta?.stop_reason ?? stopReason;
                    usage = e.usage ?? usage;
                  } else if (e.type === "error") {
                    throw new Error(e.error?.message ?? "Claude stopped with an error.");
                  }
                  // Thinking and text both count as signs of life.
                  if (Date.now() - lastProgress > 2000) {
                    lastProgress = Date.now();
                    send({ type: "progress", chars: json.length });
                  }
                }
              }

              if (stopReason === "refusal") throw new Error("Claude declined to map this file.");
              if (stopReason === "max_tokens") {
                throw new Error(
                  "The map came out too large in one go. Send fewer sheets or narrow the focus.",
                );
              }
              const result = ProcessMapSchema.safeParse(JSON.parse(json));
              if (!result.success)
                throw new Error("Claude's map didn't come back in the expected shape. Try again.");
              send({ type: "result", map: normaliseMap(result.data), usage });
            } catch (err) {
              console.error("import-map failed", err);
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
      },
    },
  },
});
