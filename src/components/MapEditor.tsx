import { useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Copy, Plus, Trash2, Undo2, X } from "lucide-react";

import { Swimlane } from "@/components/Swimlane";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  addLane,
  addStep,
  connect,
  disconnect,
  drawnOrder,
  finishDraft,
  flowsOf,
  moveStep,
  patchStep,
  relabel,
  removeLane,
  removeStep,
  renameLane,
  shiftLane,
  toDraft,
  type Draft,
} from "@/lib/import/map-structure";
import { fromMermaid, toMermaid } from "@/lib/import/mermaid";
import { numberSteps, type PartialMap, type Step } from "@/lib/import/process-map";
import { L, layoutMap } from "@/lib/import/swimlane-layout";

/**
 * The map editor: the same map two ways. Drag and drop on the swimlane, or
 * Mermaid text with the swimlane drawing beside it. Nothing is saved until
 * Save, and the version before stays in the map's history.
 */

const KINDS: [Step["kind"], string][] = [
  ["start", "Start"],
  ["task", "Step"],
  ["decision", "Decision"],
  ["wait", "Wait"],
  ["end", "End"],
  ["gap", "Gap"],
];

const field = "h-9 w-full rounded-md border border-input bg-background px-2 text-sm";

type Drag = { id: string; x: number; y: number; moved: boolean; cx: number; cy: number };

export function MapEditor({
  map,
  onClose,
  onSave,
  future,
}: {
  map: PartialMap;
  /** Keep a future state map blue while it is edited. */
  future?: boolean | undefined;
  onClose: () => void;
  onSave: (next: PartialMap, changed: string[]) => void;
}) {
  const [base] = useState(() => toDraft(map));
  const [draft, setDraft] = useState<Draft>(base);
  const [past, setPast] = useState<Draft[]>([]);
  const [mode, setMode] = useState<"board" | "text">("board");
  const [text, setText] = useState("");
  // What the text is read against, so a line deleted and retyped keeps its detail.
  const [textBase, setTextBase] = useState<Draft>(base);
  const [selected, setSelected] = useState<string | null>(null);
  const [linking, setLinking] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [leaving, setLeaving] = useState(false);

  const parsed = useMemo(
    () => (mode === "text" ? fromMermaid(text, textBase) : null),
    [mode, text, textBase],
  );
  const shown = parsed ? parsed.map : draft;
  const errors = parsed?.errors ?? [];
  const dirty = shown !== base && toMermaid(shown) + words(shown) !== toMermaid(base) + words(base);

  const change = (next: Draft, key?: string) => {
    if (next === draft) return;
    // Typing in one field is one undo, not one per letter.
    if (!key || key !== lastKey.current) setPast((p) => [...p.slice(-49), draft]);
    lastKey.current = key ?? null;
    setDraft(next);
  };
  const lastKey = useRef<string | null>(null);

  const undo = () => {
    const last = past[past.length - 1];
    if (!last) return;
    lastKey.current = null;
    setDraft(last);
    setPast(past.slice(0, -1));
  };

  const toText = () => {
    setTextBase(draft);
    setText(toMermaid(draft));
    setLinking(null);
    setMode("text");
  };
  const toBoard = () => {
    if (!parsed || parsed.errors.length) return;
    if (toMermaid(parsed.map) !== toMermaid(draft)) {
      setPast((p) => [...p.slice(-49), draft]);
      setDraft(parsed.map);
    }
    setMode("board");
  };

  const close = () => (dirty ? setLeaving(true) : onClose());
  const save = () => {
    const done = finishDraft(map, shown);
    onSave(done.map, done.changed);
  };

  const step = draft.steps.find((s) => s.id === selected) ?? null;
  const nums = useMemo(() => numberSteps(drawnOrder(draft)), [draft]);
  const label = (s: Step) => `${nums.get(s.id)}. ${s.title}`;

  const pick = (id: string) => {
    setNote("");
    if (linking && linking !== id) {
      change(connect(draft, linking, id));
      setSelected(linking);
      setLinking(null);
    } else setSelected(id);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent
        className="flex h-[100dvh] max-w-none flex-col gap-0 p-0 sm:rounded-none [&>button:last-child]:hidden"
        onEscapeKeyDown={(e) => {
          if (linking) {
            e.preventDefault();
            setLinking(null);
          }
        }}
      >
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
          <DialogTitle className="mr-2 text-base">Edit map</DialogTitle>
          <DialogDescription className="sr-only">
            Change steps, arrows and lanes by dragging them or by editing Mermaid text.
          </DialogDescription>
          <div className="inline-flex rounded-md border border-border p-0.5 text-sm">
            {(
              [
                ["board", "Drag and drop", toBoard],
                ["text", "Text (Mermaid)", toText],
              ] as const
            ).map(([key, name, go]) => (
              <button
                key={key}
                type="button"
                aria-pressed={mode === key}
                disabled={mode !== key && errors.length > 0}
                className={`rounded px-3 py-1 ${mode === key ? "bg-primary text-primary-foreground" : ""}`}
                onClick={() => mode !== key && go()}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {mode === "board" && (
              <Button size="sm" variant="ghost" onClick={undo} disabled={!past.length}>
                <Undo2 /> Undo
              </Button>
            )}
            {leaving ? (
              <>
                <span className="text-sm">Discard your changes?</span>
                <Button size="sm" variant="destructive" onClick={onClose}>
                  Discard
                </Button>
                <Button size="sm" variant="outline" onClick={() => setLeaving(false)}>
                  Keep editing
                </Button>
              </>
            ) : (
              <>
                <Button size="sm" variant="outline" onClick={close}>
                  Cancel
                </Button>
                <Button size="sm" onClick={save} disabled={!dirty || errors.length > 0}>
                  Save map
                </Button>
              </>
            )}
          </div>
        </div>

        {(note || linking) && (
          <p className="border-b border-border bg-muted px-3 py-1.5 text-sm" role="status">
            {linking ? "Now click the step the arrow should go to. Esc cancels." : note}
          </p>
        )}

        {mode === "text" ? (
          <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
            <div className="flex min-h-0 flex-col gap-2 border-b border-border p-3 lg:border-b-0 lg:border-r">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  A <code>subgraph</code> is a lane. <code>a["Step"]</code>,{" "}
                  <code>b{'{"Decision?"}'}</code>, <code>c["Unknown"]:::gap</code>.{" "}
                  <code>a --&gt;|Yes| b</code> draws an arrow. You can paste Mermaid from elsewhere.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void navigator.clipboard?.writeText(text);
                    setNote("Copied.");
                  }}
                >
                  <Copy /> Copy
                </Button>
              </div>
              <textarea
                aria-label="Mermaid text for this map"
                spellCheck={false}
                wrap="off"
                className="min-h-0 flex-1 resize-none rounded-md border border-input bg-background p-3 font-mono text-[13px] leading-5"
                value={text}
                onChange={(e) => {
                  setNote("");
                  setText(e.target.value);
                }}
              />
              {errors.length > 0 && (
                <ul className="max-h-24 overflow-auto text-xs text-destructive" role="alert">
                  {errors.map((e, i) => (
                    <li key={i}>
                      Line {e.line} can&rsquo;t be read: <code>{e.text}</code>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="min-h-0 overflow-auto bg-white p-4">
              <Swimlane
                lanes={shown.lanes}
                steps={shown.steps}
                flows={flowsOf(shown.steps)}
                future={future}
              />
            </div>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
            <Board
              future={future}
              draft={draft}
              selected={linking ?? selected}
              onPick={pick}
              onDrop={(id, lane, after) => {
                const moved = moveStep(draft, id, lane, after);
                change(moved.draft);
                setSelected(id);
                setNote(moved.note ?? "");
              }}
            />
            <aside className="max-h-[45%] shrink-0 space-y-5 overflow-y-auto border-t border-border p-3 lg:max-h-none lg:w-80 lg:border-l lg:border-t-0">
              {step ? (
                <section className="space-y-2" aria-label="Selected step">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">Step {nums.get(step.id)}</h3>
                    <button type="button" aria-label="Deselect" onClick={() => setSelected(null)}>
                      <X className="size-4" />
                    </button>
                  </div>
                  <Input
                    aria-label="Step title"
                    value={step.title}
                    onChange={(e) =>
                      change(patchStep(draft, step.id, { title: e.target.value }), `t:${step.id}`)
                    }
                  />
                  <Input
                    aria-label="Step detail"
                    placeholder="One line of detail"
                    value={step.detail}
                    onChange={(e) =>
                      change(patchStep(draft, step.id, { detail: e.target.value }), `d:${step.id}`)
                    }
                  />
                  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-2">
                    <select
                      aria-label="Shape"
                      className={field}
                      value={step.kind}
                      onChange={(e) =>
                        change(patchStep(draft, step.id, { kind: e.target.value as Step["kind"] }))
                      }
                    >
                      {KINDS.map(([v, n]) => (
                        <option key={v} value={v}>
                          {n}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Lane"
                      className={field}
                      value={step.lane}
                      onChange={(e) => change(patchStep(draft, step.id, { lane: e.target.value }))}
                    >
                      {draft.lanes.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="pt-1 text-xs font-semibold text-muted-foreground">Arrows out</p>
                  {(step.next ?? []).map((n) => {
                    const to = draft.steps.find((s) => s.id === n.to);
                    return (
                      <div key={n.to} className="flex items-center gap-2">
                        <Input
                          aria-label={`Label on the arrow to ${to?.title}`}
                          placeholder="Label"
                          className="w-20 shrink-0"
                          value={n.label}
                          onChange={(e) =>
                            change(
                              relabel(draft, step.id, n.to, e.target.value),
                              `l:${step.id}:${n.to}`,
                            )
                          }
                        />
                        <span className="min-w-0 flex-1 truncate text-sm">→ {to && label(to)}</span>
                        <button
                          type="button"
                          aria-label={`Remove the arrow to ${to?.title}`}
                          onClick={() => change(disconnect(draft, step.id, n.to))}
                        >
                          <X className="size-4" />
                        </button>
                      </div>
                    );
                  })}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button size="sm" variant="outline" onClick={() => setLinking(step.id)}>
                      <ArrowRight /> Connect to…
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const made = addStep(draft, step.lane, step.id);
                        change(made.draft);
                        setSelected(made.id);
                      }}
                    >
                      <Plus /> Add step after
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        change(removeStep(draft, step.id));
                        setSelected(null);
                      }}
                    >
                      <Trash2 /> Delete
                    </Button>
                  </div>
                </section>
              ) : (
                <p className="text-sm text-muted-foreground">
                  With a mouse, drag a step to another lane, or up and down to reorder it. Select a
                  step to rename it, change its shape, connect or delete it.
                </p>
              )}

              <section className="space-y-2" aria-label="Lanes">
                <h3 className="text-sm font-semibold">Lanes</h3>
                {draft.lanes.map((l, i) => {
                  const empty = !draft.steps.some((s) => s.lane === l.id);
                  return (
                    <div key={l.id} className="flex items-center gap-1">
                      <Input
                        aria-label={`Name of lane ${i + 1}`}
                        value={l.name}
                        onChange={(e) =>
                          change(renameLane(draft, l.id, e.target.value), `n:${l.id}`)
                        }
                      />
                      <button
                        type="button"
                        className="p-1 disabled:opacity-30"
                        aria-label={`Move ${l.name} left`}
                        disabled={i === 0}
                        onClick={() => change(shiftLane(draft, l.id, -1))}
                      >
                        <ArrowLeft className="size-4" />
                      </button>
                      <button
                        type="button"
                        className="p-1 disabled:opacity-30"
                        aria-label={`Move ${l.name} right`}
                        disabled={i === draft.lanes.length - 1}
                        onClick={() => change(shiftLane(draft, l.id, 1))}
                      >
                        <ArrowRight className="size-4" />
                      </button>
                      <button
                        type="button"
                        className="p-1 disabled:opacity-30"
                        aria-label={`Add a step in ${l.name}`}
                        title="Add a step in this lane"
                        onClick={() => {
                          const made = addStep(draft, l.id);
                          change(made.draft);
                          setSelected(made.id);
                        }}
                      >
                        <Plus className="size-4" />
                      </button>
                      <button
                        type="button"
                        className="p-1 disabled:opacity-30"
                        aria-label={`Delete ${l.name}`}
                        title={empty ? "Delete lane" : "Move its steps out first"}
                        disabled={!empty}
                        onClick={() => change(removeLane(draft, l.id))}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  );
                })}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => change(addLane(draft, "New lane"))}
                >
                  <Plus /> Add lane
                </Button>
              </section>
              <p className="text-xs text-muted-foreground">
                The version before stays in the map&rsquo;s history. If you redraw from your files,
                wording and added steps carry over, but arrows, lane moves and deletions may not.
              </p>
            </aside>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** What the Mermaid text doesn't carry but the panel can change. */
const words = (d: Draft) => d.steps.map((s) => s.detail).join("\n");

function Board({
  draft,
  selected,
  onPick,
  onDrop,
  future,
}: {
  draft: Draft;
  future?: boolean | undefined;
  selected: string | null;
  onPick: (id: string) => void;
  onDrop: (id: string, lane: string, after: string | null) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const justDragged = useRef(false);
  const flows = useMemo(() => flowsOf(draft.steps), [draft]);
  const layout = useMemo(() => layoutMap(draft.lanes, draft.steps, flows, 0), [draft, flows]);

  /** Where a pointer is on the drawing, and the lane and step above that spot. */
  const spot = (clientX: number, clientY: number, id: string) => {
    const box = svg.current?.getBoundingClientRect();
    if (!box) return null;
    const x = clientX - box.left;
    const y = clientY - box.top;
    if (x < 0 || y < 0 || x > box.width || y > box.height + L.rowH) return null;
    const lane = [...layout.lanes].reverse().find((l) => x >= l.x) ?? layout.lanes[0];
    const above = layout.steps.filter((s) => s.id !== id && s.cy < y).pop();
    return lane ? { lane, after: above?.id ?? null } : null;
  };

  const target = drag?.moved ? spot(drag.cx, drag.cy, drag.id) : null;
  const after = target ? layout.steps.find((s) => s.id === target.after) : null;
  const dragged = drag?.moved ? draft.steps.find((s) => s.id === drag.id) : null;

  return (
    <div
      className="min-h-0 min-w-0 flex-1 overflow-auto bg-white p-4"
      onPointerDown={(e) => {
        justDragged.current = false;
        // A finger scrolls the map; the side panel does the moving on touch.
        if (e.button !== 0 || e.pointerType === "touch") return;
        const id = (e.target as Element).closest("[data-step]")?.getAttribute("data-step");
        if (!id) return;
        e.preventDefault();
        setDrag({ id, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, moved: false });
      }}
      onPointerMove={(e) => {
        if (!drag) return;
        const moved = drag.moved || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6;
        // Captured only once it is a drag, so a plain click still reaches the step.
        if (moved && !drag.moved) e.currentTarget.setPointerCapture(e.pointerId);
        setDrag({ ...drag, moved, cx: e.clientX, cy: e.clientY });
      }}
      onPointerUp={(e) => {
        if (drag?.moved) {
          justDragged.current = true;
          const to = spot(e.clientX, e.clientY, drag.id);
          if (to) onDrop(drag.id, to.lane.id, to.after);
        }
        setDrag(null);
      }}
      onPointerCancel={() => setDrag(null)}
      onClickCapture={(e) => {
        if (justDragged.current) e.stopPropagation();
        justDragged.current = false;
      }}
    >
      <div className="relative w-max select-none">
        <Swimlane
          ref={svg}
          lanes={draft.lanes}
          steps={draft.steps}
          flows={flows}
          future={future}
          activeStep={selected}
          onStep={(s) => onPick(s.id)}
        />
        {target && (
          <>
            <div
              className="pointer-events-none absolute top-0 h-full rounded-lg border-2 border-[#0b5c3f] bg-[#0b5c3f]/5"
              style={{ left: target.lane.x, width: layout.laneW }}
            />
            <div
              className="pointer-events-none absolute h-1 rounded bg-[#0b5c3f]"
              style={{
                left: target.lane.x + 16,
                width: layout.laneW - 32,
                top: after ? after.cy + after.h / 2 + L.rowGap / 2 : L.headH + L.pad / 2,
              }}
            />
          </>
        )}
      </div>
      {drag?.moved && dragged && (
        <div
          className="pointer-events-none fixed z-[60] max-w-48 truncate rounded-md border border-[#0b5c3f] bg-white px-3 py-2 text-sm font-semibold text-[#1a1a1a] shadow-lg"
          style={{ left: drag.cx + 12, top: drag.cy + 12 }}
        >
          {dragged.title}
        </div>
      )}
    </div>
  );
}
