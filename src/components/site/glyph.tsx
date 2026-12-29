import {
  ClipboardCheck,
  Flag,
  ListChecks,
  Shuffle,
  TrendingUp,
  Workflow,
  type LucideIcon,
} from "lucide-react";

import { tint, type JobId } from "@/content/jobs";

/** The glyph each job goes by, wherever its colour appears. */
export const JOB_ICON: Record<JobId, LucideIcon> = {
  map: Workflow,
  scope: ClipboardCheck,
  choose: ListChecks,
  plan: Flag,
  change: Shuffle,
  benefits: TrendingUp,
};

const SIZES = {
  sm: ["size-6 rounded-[7px]", "size-3.5"],
  md: ["size-9 rounded-[9px]", "size-[18px]"],
  lg: ["size-12 rounded-[12px]", "size-6"],
} as const;

/** A small picture of what something is, on a job's colour. Decoration only: the words beside it say it. */
export function Glyph({
  icon,
  job,
  size = "md",
  plain = false,
  className = "",
}: {
  icon?: LucideIcon | undefined;
  job: JobId;
  size?: keyof typeof SIZES;
  /** On a block that is already the job's colour: a white tile instead. */
  plain?: boolean;
  className?: string;
}) {
  const Icon = icon ?? JOB_ICON[job];
  const [box, mark] = SIZES[size];
  return (
    <span
      aria-hidden
      style={plain ? undefined : tint(job)}
      className={`grid shrink-0 place-items-center ${box} ${plain ? "bg-white/90 text-[#16181a]" : ""} ${className}`}
    >
      <Icon className={mark} strokeWidth={2.1} />
    </span>
  );
}
