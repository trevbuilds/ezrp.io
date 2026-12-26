import { THREADS, type Thread } from "./threads";

/** Which problem the sample follows. On the navy hero, above the player. */
export function ThreadPicker({
  value,
  onPick,
}: {
  value: Thread;
  onPick: (thread: Thread) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2" role="group" aria-label="Follow">
      <span className="text-[13.5px] text-[#c9cee0]">Follow one problem</span>
      {THREADS.map((x) => (
        <button
          key={x.id}
          type="button"
          aria-pressed={x.id === value.id}
          onClick={() => onPick(x)}
          className={`rounded-full border px-3.5 py-1.5 text-[13.5px] font-medium transition ${
            x.id === value.id
              ? "border-[#f6f1ea] bg-[#f6f1ea] text-[oklch(0.19_0.055_265)]"
              : "border-white/30 text-[#f6f1ea] hover:border-white/70"
          }`}
        >
          {x.name}
        </button>
      ))}
    </div>
  );
}
