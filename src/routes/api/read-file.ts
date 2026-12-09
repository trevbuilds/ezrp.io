import { costUsd, mergeUsage, resolveModel, type Usage } from "@/lib/ai-model";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

/**
 * Reads a PDF or a set of pictures once and returns what's in them as plain
 * lines, page by page, so the mapping steps can treat them like any other
 * file. Diagrams come back as Lane / Step / Arrow / Note lines, the same shape
 * a Visio or draw.io file produces when read directly.
 *
 * Nothing is stored. The response is the same newline-delimited JSON as
 * /api/import-map: {type:"delta"|"thinking"|"done"|"error"}. A file too long
 * to finish ends with stopReason "max_tokens" rather than an error, so the
 * pages read so far can be kept.
 */

/** The AI service caps a request at 32 MB; this matches the browser-side cap in ai-read.ts. */
const MAX_TOTAL_CHARS = 30_000_000;

const Part = z.object({
  note: z.string().max(300).optional(),
  mediaType: z.enum(["application/pdf", "image/png", "image/jpeg", "image/gif", "image/webp"]),
  data: z.string().max(MAX_TOTAL_CHARS),
});

const Body = z.object({
  purpose: z.enum(["document", "figures"]),
  fileName: z.string().max(300),
  parts: z
    .array(Part)
    .min(1)
    .max(24)
    .refine((ps) => ps.reduce((a, p) => a + p.data.length, 0) <= MAX_TOTAL_CHARS),
});

const readJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "pages"],
  properties: {
    title: { type: "string" },
    pages: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["n", "kind", "relevant", "lines"],
        properties: {
          n: { type: "integer" },
          kind: { type: "string", enum: ["text", "diagram", "table", "photo", "other"] },
          relevant: { type: "boolean" },
          lines: { type: "array", items: { type: "string" } },
        },
      },
    },
  },
} as const;

const SYSTEM = `You read files an organisation has uploaded so that its current-state business processes can be mapped. You transcribe; you do not summarise, interpret, improve or add anything.

Keep the source's own words, names, numbers and spelling. Where something can't be read, write [unreadable] rather than guessing. Use Australian English only for the few words that are your own.`;

const DIAGRAM_RULES = `Diagrams (process maps, swimlanes, flowcharts, BPMN, value-stream maps, org charts with hand-offs, whiteboard sketches): transcribe the whole diagram as structure, one item per line:
  "Lane: <name>" for each lane or pool, in order.
  "Step S1: <text exactly as written> (lane: <lane name>; shape: start|end|task|decision|document|data|system|other)". Leave out "lane: …" when there are no lanes.
  "Arrow: S1 → S2" for each connector, with " (<label>)" when it is labelled ("Yes", "Over $5k").
  "Note: <text>" for annotations, callouts, sticky notes, pain-point markers, legends and titles.
Number steps S1, S2… in the order the flow reads, unique across the whole file. Every connector you can see becomes an Arrow line, including loops back. If a box is cut off at the edge of an image, transcribe what is visible.`;

const DOCUMENT_TASK = `This is a PDF: a procedure, policy, current-state document, process map export, slide deck, report or a scan of any of these.

Return one entry per page, in order, with n as the page number (1 for the first page).
- kind: text, diagram, table, photo or other.
- relevant: false for pages with nothing about how work is done (covers, contents, version history, blank pages, glossaries, legal boilerplate, photos of people). Their lines are empty.
- Text and table pages: lines are the passages that describe how work is done today or must be done (who does what, in which system, when, how many, approvals and limits, rules, exceptions, problems, workarounds). Keep them near-verbatim, one paragraph, bullet or table row per line. Headings start with "## ". Table rows read "Column: value | Column: value". Leave out running headers, footers and page numbers. When a page is mostly relevant, transcribe all of it.
- ${DIAGRAM_RULES}
- title: the document's title, or "".`;

const FIGURES_TASK = `These are pictures: photos, screenshots, scans or images taken from a Word or PowerPoint file. Each picture is introduced by a label ("Figure 1"). A picture split into slices is labelled with its slice number; treat the slices as one picture and don't repeat what appears in two slices.

Return one entry per figure (not per slice), with n as the figure number.
- kind: diagram, text, table, photo or other.
- relevant: false for logos, decorative images, photos of people or places, charts and screenshots with nothing about how a process works. Their lines are empty.
- Text, table and screenshot pictures: transcribe the words that describe how work is done, one line per paragraph or row.
- ${DIAGRAM_RULES}
- title: "".`;

type Line =
  | { type: "delta"; text: string }
  | { type: "thinking" }
  | { type: "done"; stopReason: string | null; usage?: Usage | null }
  | { type: "error"; message: string };

export const Route = createFileRoute("/api/read-file")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!process.env["ANTHROPIC_API_KEY"] && !request.headers.get("x-ai-key")) {
          return Response.json(
            {
              message:
                "Reading files isn't switched on yet: the AI key is missing from the site's settings.",
            },
            { status: 503 },
          );
        }
        // Refuse oversized bodies before reading them into memory.
        const length = Number(request.headers.get("content-length") ?? 0);
        if (length > MAX_TOTAL_CHARS + 100_000) {
          return Response.json(
            {
              message:
                "That file is too big to read in one go. Split it, or save just the pages about the process.",
            },
            { status: 413 },
          );
        }
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) {
          return Response.json(
            { message: "That file couldn't be sent for reading." },
            { status: 400 },
          );
        }
        const { purpose, fileName, parts } = parsed.data;
        const { spendAllowance, recordSpend } = await import("@/lib/allowance.server");
        const allowed = await spendAllowance(request, "read-file");
        if (!allowed.ok) return allowed.response;
        const key = allowed.key ?? "";
        const model = await resolveModel("read-file", { userId: allowed.userId });

        const content: unknown[] = [];
        for (const p of parts) {
          if (p.note) content.push({ type: "text", text: p.note });
          content.push(
            p.mediaType === "application/pdf"
              ? {
                  type: "document",
                  source: { type: "base64", media_type: p.mediaType, data: p.data },
                }
              : {
                  type: "image",
                  source: { type: "base64", media_type: p.mediaType, data: p.data },
                },
          );
        }
        content.push({
          type: "text",
          text: `File: ${fileName}\n\n${purpose === "document" ? DOCUMENT_TASK : FIGURES_TASK}`,
        });

        const upstream = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": key,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model,
            max_tokens: 32000,
            stream: true,
            system: SYSTEM,
            messages: [{ role: "user", content }],
            output_config: {
              effort: "low",
              format: { type: "json_schema", schema: readJsonSchema },
            },
          }),
        });

        if (!upstream.ok || !upstream.body) {
          const detail = await upstream.text().catch(() => "");
          console.error("read-file upstream error", upstream.status, detail.slice(0, 500));
          const message =
            upstream.status === 401
              ? allowed.ownKey
                ? "Your own AI key was rejected. Check it, or remove it to use the free allowance."
                : "The AI key was rejected. Check the site's settings."
              : upstream.status === 429 || upstream.status === 529
                ? "Our AI is busy right now. Try again in a minute."
                : upstream.status === 413 || /too (large|long)|maximum|pages/i.test(detail)
                  ? `${fileName} is too long to read in one go. Split it, or save just the pages about the process.`
                  : `We couldn't read ${fileName} (error ${upstream.status}).`;
          return Response.json({ message }, { status: 502 });
        }

        const encoder = new TextEncoder();
        const body = new ReadableStream<Uint8Array>({
          async start(controller) {
            const send = (line: Line) =>
              controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
            let pending = "";
            let lastFlush = 0;
            let lastBeat = 0;
            let stopReason: string | null = null;
            let usage: Usage | null = null;
            const flush = (force = false) => {
              if (pending && (force || Date.now() - lastFlush > 150)) {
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
                    usage?: Usage;
                    message?: { usage?: Usage };
                    error?: { message?: string };
                  };
                  if (e.type === "message_start") usage = mergeUsage(usage, e.message?.usage);
                  if (e.type === "content_block_delta" && e.delta?.type === "text_delta") {
                    pending += e.delta.text ?? "";
                  } else if (e.type === "message_delta") {
                    stopReason = e.delta?.stop_reason ?? stopReason;
                    usage = mergeUsage(usage, e.usage);
                  } else if (e.type === "error") {
                    throw new Error(e.error?.message ?? "The AI stopped with an error.");
                  }
                  if (Date.now() - lastBeat > 1500) {
                    lastBeat = Date.now();
                    send({ type: "thinking" });
                  }
                  flush();
                }
              }
              flush(true);
              if (stopReason === "refusal") throw new Error(`We couldn't read ${fileName}.`);
              // Record before done/close — spend after close was dropped on serverless.
              await recordSpend(allowed.meter, "read-file", costUsd(model, usage), {
                model,
                usage,
              });
              send({ type: "done", stopReason, usage });
            } catch (err) {
              console.error("read-file failed", err);
              flush(true);
              await recordSpend(allowed.meter, "read-file", costUsd(model, usage), {
                model,
                usage,
              }).catch(() => {});
              send({
                type: "error",
                message: err instanceof Error ? err.message : "Something went wrong.",
              });
            } finally {
              try {
                controller.close();
              } catch {
                /* already closed */
              }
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
