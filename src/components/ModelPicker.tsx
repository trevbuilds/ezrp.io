import {
  AVAILABLE_MODELS,
  MODEL_BRANDS,
  recommendModel,
  brandForModel,
  underlyingModelId,
  HAIKU,
  type Expertise,
  type ModelChoice,
} from "@/lib/ai-model";

const OPTIONS: { id: ModelChoice; brand: string; blurb: string }[] = [
  { id: "auto", brand: "Auto", blurb: "Picks the right one for each job" },
  ...AVAILABLE_MODELS.filter((id) => id !== HAIKU).map((id) => ({
    id,
    brand: MODEL_BRANDS[id].brand,
    blurb: MODEL_BRANDS[id].blurb,
  })),
];

/**
 * Model chooser for profile and Ask-or-change chat chrome.
 * Full: radio cards with blurbs. Compact: a single select for the chat panel.
 * Shows brand names plus the Claude API id each pick resolves to.
 * “Best for you” / “Recommended” shifts with expertise + optional task.
 */
export function ModelPicker({
  value,
  onChange,
  disabled,
  expertise = "beginner",
  task = null,
  variant = "full",
  name = "ai-model",
}: {
  value: ModelChoice;
  onChange: (next: ModelChoice) => void;
  disabled?: boolean;
  expertise?: Expertise;
  /** Current job context when known (map, harvest, multi-doc, …). */
  task?: string | null;
  /** Compact fits the chat composer; full is the profile grid. */
  variant?: "full" | "compact";
  /** Radio group / select id when more than one picker is on the page. */
  name?: string;
}) {
  const tip = recommendModel({ expertise, task });
  // Brand names only: vendor model ids never show to people.
  const resolved = underlyingModelId(value, task);
  const selectedLabel =
    value === "auto"
      ? resolved
        ? `Auto → ${brandForModel(resolved)}`
        : "Auto · picks per job"
      : brandForModel(value);

  if (variant === "compact") {
    return (
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <label htmlFor={name} className="text-xs font-medium text-foreground">
          Model
        </label>
        <select
          id={name}
          name={name}
          value={value}
          disabled={disabled}
          aria-label="AI model"
          onChange={(e) => {
            const next = e.target.value;
            if (next === "auto" || AVAILABLE_MODELS.includes(next as (typeof AVAILABLE_MODELS)[number])) {
              onChange(next as ModelChoice);
            }
          }}
          className="h-8 min-w-[9.5rem] flex-1 rounded-md border border-border bg-background px-2 text-xs text-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          {OPTIONS.map((opt) => {
            const underlying = underlyingModelId(opt.id, task);
            const recommended = tip.choice === opt.id ? ` · ${tip.label}` : "";
            const resolve =
              opt.id === "auto"
                ? underlying
                  ? ` → ${MODEL_BRANDS[underlying].brand}`
                  : ""
                : "";
            return (
              <option key={opt.id} value={opt.id}>
                {opt.brand}
                {resolve}
                {recommended}
              </option>
            );
          })}
        </select>
        <p className="w-full truncate text-[11px] leading-snug text-muted-foreground">
          {selectedLabel}
        </p>
      </div>
    );
  }

  return (
    <fieldset disabled={disabled} className="space-y-2">
      <legend className="sr-only">AI model</legend>
      <p className="text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{tip.label}:</span> {tip.reason}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {OPTIONS.map((opt) => {
          const active = value === opt.id;
          const highlighted = tip.choice === opt.id;
          const underlying = underlyingModelId(opt.id, task);
          return (
            <label
              key={opt.id}
              className={`flex cursor-pointer flex-col rounded-lg border px-3 py-2.5 ${
                active
                  ? "border-[oklch(0.19_0.055_265)] bg-[oklch(0.97_0.01_265)]"
                  : "border-border bg-white"
              }`}
            >
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name={name}
                  className="sr-only"
                  checked={active}
                  onChange={() => onChange(opt.id)}
                />
                <span className="text-sm font-semibold">{opt.brand}</span>
                {highlighted ? (
                  <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    {tip.label}
                  </span>
                ) : null}
              </span>
              <span className="mt-0.5 text-xs text-muted-foreground">{opt.blurb}</span>
              {opt.id === "auto" && underlying ? (
                <span className="mt-1 text-[10.5px] text-muted-foreground">
                  → {brandForModel(underlying)}
                </span>
              ) : null}
            </label>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        Selected:{" "}
        <span className="font-medium text-foreground">{selectedLabel}</span>
      </p>
    </fieldset>
  );
}
