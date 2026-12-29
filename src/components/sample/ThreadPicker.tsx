import { THREADS, type Thread } from "./threads";

/** Which problem the sample follows. It sits above the player. */
export function ThreadPicker({
  value,
  onPick,
}: {
  value: Thread;
  onPick: (thread: Thread) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2" role="group" aria-label="Follow">
      <span className="text-[14.5px] text-muted-foreground">Follow one problem</span>
      {THREADS.map((x) => (
        <button
          key={x.id}
          type="button"
          aria-pressed={x.id === value.id}
          onClick={() => onPick(x)}
          className={`min-h-9 rounded-[5px] border px-3.5 py-1.5 text-[14.5px] font-medium transition ${
            x.id === value.id
              ? "border-foreground bg-foreground text-background"
              : "border-foreground/25 text-foreground hover:border-foreground"
          }`}
        >
          {x.name}
        </button>
      ))}
    </div>
  );
}
