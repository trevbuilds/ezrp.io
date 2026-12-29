import { LogoMark } from "@/components/Logo";
import { useSession } from "@/lib/import/session";
import { usePartner } from "@/lib/partner";
import { projectTitle } from "@/lib/saved-projects";

/**
 * Print/PDF only: Ezrp branding, company, project and the sources the work
 * rests on. Screen chrome (nav, project bar, chat) is hidden separately.
 */
export function PrintMasthead() {
  const s = useSession();
  const partner = usePartner();
  const org = s.intake.organisation?.trim() ?? "";
  const title = projectTitle(s);
  const hasWork = s.outline !== null || s.runs.some((r) => r.status === "done");

  const sources: string[] = [];
  const seen = new Set<string>();
  const add = (name: string) => {
    const n = name.trim();
    if (!n || seen.has(n)) return;
    seen.add(n);
    sources.push(n);
  };
  for (const w of s.workbooks) add(w.fileName);
  for (const r of s.runs) {
    if (r.status !== "done") continue;
    for (const st of r.map.steps ?? []) {
      for (const ref of st.sources ?? []) {
        const where = ref.split("!")[0]?.trim();
        if (where) add(where);
      }
    }
  }

  return (
    <header className="print-doc-masthead mb-5 hidden border-b border-black/15 pb-3 print:block">
      <div className="flex items-center gap-2.5 text-[#1a1a1a]">
        {!partner && <LogoMark className="h-6 w-6 shrink-0" />}
        <div>
          <p className="text-[15px] font-semibold tracking-[-0.01em]">
            {partner ? partner.firm : "Easy Resource Planning"}
          </p>
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-black/50">
            {partner ? "Draft" : "ezrp · draft"}
          </p>
        </div>
      </div>
      {hasWork && (
        <dl className="mt-3 space-y-1 text-[13px] text-[#1a1a1a]">
          {org ? (
            <div className="flex gap-3">
              <dt className="w-[4.5rem] shrink-0 text-black/50">Company</dt>
              <dd className="min-w-0 font-medium">{org}</dd>
            </div>
          ) : null}
          <div className="flex gap-3">
            <dt className="w-[4.5rem] shrink-0 text-black/50">Project</dt>
            <dd className="min-w-0 font-medium">{title}</dd>
          </div>
          {sources.length > 0 ? (
            <div className="flex gap-3">
              <dt className="w-[4.5rem] shrink-0 text-black/50">Sources</dt>
              <dd className="min-w-0 leading-snug">{sources.join(" · ")}</dd>
            </div>
          ) : null}
        </dl>
      )}
    </header>
  );
}
