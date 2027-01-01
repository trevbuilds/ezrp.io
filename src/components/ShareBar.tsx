import { Eye, X } from "lucide-react";
import { useEffect } from "react";

import { refuseChange, useReadOnly, useRefused } from "@/lib/import/session";
import { setProjectNotice, useOpenProject, useProjectNotice } from "@/lib/saved-projects";

/** Boxes that change nothing in the project, so they stay open to everybody. */
const OWN_BOX = 'input[type="search"], [data-own-box], [role="dialog"] *';

/**
 * What a person needs to know about a project somebody else shared: that they
 * are looking and not changing, and anything that happened to it while it was
 * open here.
 */
export function ShareBar() {
  const notice = useProjectNotice();
  const locked = useReadOnly();
  const refused = useRefused();
  const role = useOpenProject()?.role;

  // Typing into a box that can't be saved would look like it worked.
  useEffect(() => {
    if (!locked) return;
    const stop = (e: Event) => {
      const at = e.target;
      if (!(at instanceof Element) || !at.closest("main") || at.closest(OWN_BOX)) return;
      e.preventDefault();
      refuseChange();
    };
    document.addEventListener("beforeinput", stop, true);
    return () => document.removeEventListener("beforeinput", stop, true);
  }, [locked]);

  return (
    <>
      {locked && (
        <div
          className={`border-t px-5 py-1.5 text-[13px] text-[#1a1a1a] print:hidden md:px-12 ${
            refused ? "border-[#d9a514] bg-[#fff7e6]" : "border-border bg-[#f5f5f7]"
          }`}
        >
          <p role="status" className="flex items-start gap-2">
            <Eye className="mt-[3px] size-3.5 shrink-0" aria-hidden />
            <span className="min-w-0">
              {refused ? "That wasn't changed. " : ""}
              {role === "approve"
                ? "This project is shared with you to read and approve. Only its editors can change it."
                : "This project is shared with you to read. Only its editors can change it."}
            </span>
          </p>
        </div>
      )}
      {notice && (
        <div className="flex items-start gap-3 border-t border-[#d9a514] bg-[#fff7e6] px-5 py-1.5 text-[13px] text-[#1a1a1a] print:hidden md:px-12">
          <p role="status" className="min-w-0 flex-1">
            {notice}
          </p>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setProjectNotice(null)}
            className="shrink-0 rounded p-0.5 hover:bg-white"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
