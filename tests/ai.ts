/** A stand-in for /api/import-map that streams the saved Tallowbrook answers. */
import fixture from "./fixtures/tallowbrook.json";

export type Sent = {
  mode: string;
  text: string;
  files: string[];
  context: { more?: Record<string, string>; golive?: string };
  process?: { id: string; name: string };
  stream?: string;
};

export const tallowbrook = fixture;
/** A copy a test can change without touching the next test. */
export const copy = <T>(x: T): T => structuredClone(x);

const NOTES = `[0:12] Facilitator: How does an invoice get paid today?
[0:25] AP officer: It lands in the shared mailbox and I key it into Ledgerline.`;

export const files = () => [
  {
    fileName: "AP workshop.vtt",
    sheets: [
      {
        name: "AP workshop",
        kind: "transcript" as const,
        rows: NOTES.split("\n").map((l) => [l]),
      },
    ],
  },
];

type Answers = Partial<Record<string, unknown>>;

/** The saved answer for a request, or the test's own in its place. */
function answer(req: Sent, own: Answers): unknown {
  if (own[req.mode] !== undefined) {
    const v = own[req.mode];
    return typeof v === "function" ? (v as (r: Sent) => unknown)(req) : v;
  }
  if (req.mode === "map") return (fixture.maps as Record<string, unknown>)[req.process!.id];
  return (fixture as Record<string, unknown>)[req.mode];
}

/** Answers every AI request from the fixture. Returns what was asked, in order. */
export function fakeAi(own: Answers = {}, { hold }: { hold?: Promise<void> } = {}): Sent[] {
  const sent: Sent[] = [];
  globalThis.fetch = (async (url: RequestInfo | URL, init?: RequestInit) => {
    if (!String(url).endsWith("/api/import-map")) throw new Error(`Unexpected request: ${url}`);
    const req = JSON.parse(String(init?.body)) as Sent;
    sent.push(req);
    const json = JSON.stringify(answer(req, own));
    const enc = new TextEncoder();
    const line = (o: unknown) => enc.encode(`${JSON.stringify(o)}\n`);
    return new Response(
      new ReadableStream({
        async start(c) {
          c.enqueue(line({ type: "thinking" }));
          await hold;
          // A few uneven pieces, so half-written JSON is parsed along the way.
          const size = Math.ceil(json.length / 5);
          for (let i = 0; i < json.length; i += size)
            c.enqueue(line({ type: "delta", text: json.slice(i, i + size) }));
          c.enqueue(line({ type: "done", stopReason: "end_turn", usage: null }));
          c.close();
        },
      }),
    );
  }) as typeof fetch;
  return sent;
}
