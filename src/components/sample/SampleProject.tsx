import { Pause, Play, RotateCcw } from "lucide-react";

import { LogoMark } from "@/components/Logo";
import { useWidth } from "@/hooks/use-width";

import { SCENES, useFilm } from "./film";
import { SCENE_VIEWS } from "./scenes";
import type { Thread } from "./threads";

/**
 * The command centre, playing a made-up project from notes to benefits. It
 * runs on pre-made results, so there is no waiting and no sign-in, and the
 * strip along the bottom follows one problem through every step.
 */
export function SampleProject({ thread, start = 0 }: { thread: Thread; start?: number }) {
  const film = useFilm(start);
  const [box, w] = useWidth<HTMLDivElement>();
  const narrow = w > 0 && w < 720;
  const now = SCENES[film.scene]!;
  const View = SCENE_VIEWS[now.key];
  const said = thread.says[now.key];

  return (
    <section
      ref={(el) => {
        film.root.current = el;
      }}
      aria-label="Sample project, from notes to benefits"
      className="overflow-hidden rounded-[18px] border border-black/5 bg-card text-left text-foreground shadow-[0_40px_90px_-30px_rgba(2,8,28,.75)] dark:border-white/15"
    >
      <div ref={box}>
        <div className="flex items-center gap-x-3 border-b border-border px-4 py-2.5 text-[13px] md:px-6">
          <LogoMark className="size-[18px] shrink-0" />
          <b className="truncate font-semibold">Northbank Water</b>
          <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-[12px] text-muted-foreground">
            Sample<span className="hidden sm:inline">: a made-up project</span>
          </span>
          <span className="ml-auto hidden shrink-0 tabular-nums text-muted-foreground sm:inline">
            {now.when}
          </span>
          <button
            type="button"
            onClick={film.toggle}
            className="inline-flex h-8 shrink-0 max-sm:ml-auto items-center gap-1.5 rounded-full bg-foreground pl-2.5 pr-3.5 text-[13px] font-medium text-background transition hover:opacity-85"
          >
            {film.playing ? (
              <Pause className="size-3.5" />
            ) : film.ended ? (
              <RotateCcw className="size-3.5" />
            ) : (
              <Play className="size-3.5" />
            )}
            {film.playing ? "Pause" : film.ended ? "Again" : "Play"}
          </button>
        </div>

        <div className="relative h-[540px] overflow-hidden md:h-[530px]" key={now.key}>
          <View t={film.t} thread={thread} narrow={narrow} />
        </div>

        {/* The thread: one problem, followed through every step. Also the way to move about. */}
        <div className="border-t border-border bg-background">
          <ol className="grid grid-cols-6">
            {SCENES.map((s, i) => {
              const on = i === film.scene;
              const past = i < film.scene;
              const fill = past ? 1 : on ? film.progress : 0;
              const line = thread.says[s.key];
              return (
                <li key={s.key} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => film.pick(i)}
                    aria-current={on ? "step" : undefined}
                    className="group flex h-full w-full flex-col justify-start px-1.5 pb-2.5 text-left transition hover:bg-muted/60 md:px-3 md:pb-4 md:first:pl-6"
                  >
                    <span className="-mx-1.5 block h-[3px] bg-border md:-mx-3">
                      <i className="block h-full bg-primary" style={{ width: `${fill * 100}%` }} />
                    </span>
                    <span
                      className={`mt-2 block truncate text-center text-[11.5px] font-semibold md:mt-3 md:text-left md:text-[14px] ${
                        on || past ? "" : "text-muted-foreground"
                      }`}
                    >
                      {s.label}
                    </span>
                    <span
                      className={`mt-1 hidden text-[12.5px] leading-[1.35] transition-opacity duration-500 md:block ${
                        on || past ? "opacity-100" : "opacity-0"
                      } ${on ? "" : "text-muted-foreground"}`}
                    >
                      {line.text}
                      <span className="mt-1 block font-mono text-[11.5px] text-primary">
                        {line.ref}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="min-h-[58px] border-t border-border px-4 py-2.5 text-[13px] leading-snug md:hidden">
            {said.text}
            <span className="ml-1.5 whitespace-nowrap font-mono text-[11.5px] text-primary">
              {said.ref}
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
