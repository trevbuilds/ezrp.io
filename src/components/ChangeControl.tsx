import { Link } from "@tanstack/react-router";
import { GitPullRequestArrow, Lock, ShieldCheck } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import {
  baselineOf,
  control,
  OPEN,
  pending,
  setBaseline,
  type BaselineArea,
  type ChangeArea,
} from "@/lib/import/change";
import { useSession } from "@/lib/import/session";

/**
 * Baseline and change status for Scope, Plan and Deliver: whether the step
 * is agreed, and whether the working copy has moved away from what was
 * agreed. The register itself lives on /changes.
 */

const when = (iso: string) =>
  new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });

/** The name to put against a decision by default: the signed-in person, if any. */
export function useMyName(): string {
  const auth = useAuth();
  return auth.status === "signed-in" ? (auth.name ?? auth.email ?? "") : "";
}

const LABEL: Record<BaselineArea, string> = { scope: "scope", plan: "plan" };

/** A dialog to agree the current scope or plan as the baseline. */
export function BaselineDialog({
  area,
  open,
  onOpenChange,
}: {
  area: BaselineArea;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const s = useSession();
  const me = useMyName();
  const [by, setBy] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const first = !baselineOf(s, area);
  const scopeFirst = area === "plan" && !baselineOf(s, "scope");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Baseline the {LABEL[area]}</DialogTitle>
          <DialogDescription>
            {first
              ? `Records the ${LABEL[area]} as agreed. From then on, anything that differs from it is a change, and goes through a change request before it becomes the new baseline.`
              : `Records the ${LABEL[area]} as it stands now as the next baseline version. Use a change request instead if the difference needs approving.`}
          </DialogDescription>
        </DialogHeader>
        {scopeFirst && (
          <p className="rounded-md bg-[oklch(0.94_0.07_85)] px-3 py-2 text-sm text-[oklch(0.42_0.1_5)]">
            The scope isn&rsquo;t baselined yet. Programmes usually agree scope first, so the plan
            has something fixed to be measured against.
          </p>
        )}
        <label className="block text-sm">
          <span className="font-medium">Agreed by</span>
          <input
            value={by || me}
            onChange={(e) => setBy(e.target.value)}
            placeholder="Steering committee, or the sponsor's name"
            className="mt-1 w-full rounded-md border border-border px-2 py-1.5"
          />
        </label>
        <label className="block text-sm">
          <span className="font-medium">Note</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder={
              area === "scope"
                ? "Signed off at steering committee on 12 December"
                : "Plan agreed with the implementation partner"
            }
            className="mt-1 w-full rounded-md border border-border px-2 py-1.5"
          />
        </label>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              const err = setBaseline(area, by || me, note);
              if (err) return setError(err);
              setNote("");
              onOpenChange(false);
            }}
          >
            <Lock /> Baseline it
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * One line of status under a step's heading: not baselined, matches the
 * baseline, or changed since it (with what to do about it).
 */
export function ChangeBar({ area, compact = false }: { area: ChangeArea; compact?: boolean }) {
  const s = useSession();
  const [open, setOpen] = useState(false);
  const base: BaselineArea = area === "scope" ? "scope" : "plan";
  const b = baselineOf(s, base);
  const c = control(s);
  const p = pending(s);
  const mine = area === "scope" ? p.scope : area === "plan" ? [...p.plan, ...p.deliver] : p.deliver;
  const unraised = mine.filter((x) => p.unraised.includes(x));
  const openCrs = c.requests.filter(
    (r) =>
      OPEN.includes(r.status) &&
      r.areas.some((a) => (base === "scope" ? a === "scope" : a !== "scope")),
  );
  const ready =
    base === "scope" ? s.scope.status === "done" && !!s.scope.data : s.plan.status === "done";
  const variances = area === "deliver" ? p.variances.length : 0;

  const cls = compact
    ? "flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]"
    : "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-4 py-3 text-sm print:hidden";

  if (!b)
    return (
      <div
        className={`${cls} ${compact ? "" : "border-dashed border-border bg-white text-[#1a1a1a]"}`}
      >
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <ShieldCheck className="size-4" aria-hidden />
          {base === "scope" ? "Scope" : "Plan"} not baselined yet
          {!compact &&
            (base === "scope"
              ? ". Once it's agreed, baseline it so later changes go through change control."
              : ". Once it's agreed, baseline it so slips and changes are measured against it.")}
        </span>
        {ready && (
          <Button size="sm" variant="outline" onClick={() => setOpen(true)} className="h-7">
            <Lock /> Baseline {LABEL[base]}
          </Button>
        )}
        {!compact && (
          <Link to="/app/changes" className="underline underline-offset-2">
            Change control
          </Link>
        )}
        <BaselineDialog area={base} open={open} onOpenChange={setOpen} />
      </div>
    );

  const changed = mine.length > 0;
  return (
    <div
      className={`${cls} ${
        compact
          ? ""
          : changed
            ? "border-[oklch(0.8_0.1_80)] bg-[oklch(0.97_0.04_85)] text-[#1a1a1a]"
            : "border-border bg-white text-[#1a1a1a]"
      }`}
    >
      <span className="inline-flex items-center gap-1.5">
        <Lock className="size-3.5 text-primary" aria-hidden />
        <b>
          {base === "scope" ? "Scope" : "Plan"} baseline v{b.version}
        </b>
        <span className="text-muted-foreground">
          agreed {when(b.at)}
          {b.by && b.by !== "Not recorded" ? ` by ${b.by}` : ""}
        </span>
      </span>
      {changed ? (
        <span className="font-medium text-[oklch(0.42_0.1_5)]">
          {mine.length} change{mine.length === 1 ? "" : "s"} since
          {unraised.length
            ? `, ${unraised.length} not yet in a change request`
            : ", all in a change request"}
        </span>
      ) : (
        <span className="text-muted-foreground">Matches the baseline</span>
      )}
      {variances > 0 && (
        <span className="text-muted-foreground">
          {variances} date{variances === 1 ? "" : "s"} moved within the {c.tolerance}-day tolerance
        </span>
      )}
      {openCrs.length > 0 && (
        <span className="text-muted-foreground">
          {openCrs.length} open change request{openCrs.length === 1 ? "" : "s"}
        </span>
      )}
      <span className="ml-auto flex flex-wrap gap-2">
        {unraised.length > 0 && (
          <Button size="sm" className="h-7" asChild>
            <Link to="/app/changes" search={{ raise: area }}>
              <GitPullRequestArrow /> Raise change request
            </Link>
          </Button>
        )}
        <Button size="sm" variant="outline" className="h-7" asChild>
          <Link to="/app/changes">Change control</Link>
        </Button>
      </span>
    </div>
  );
}
