import {
  AVAILABLE_MODELS,
  MODEL_BRANDS,
  type ModelChoice,
} from "@/lib/ai-model";

const OPTIONS: { id: ModelChoice; brand: string; blurb: string }[] = [
  { id: "auto", brand: "Auto", blurb: "Picks cost vs quality for each job" },
  ...AVAILABLE_MODELS.map((id) => ({
    id,
    brand: MODEL_BRANDS[id].brand,
    blurb: MODEL_BRANDS[id].blurb,
  })),
];

/**
 * Compact model chooser for profile (and later map chrome).
 * Shows brand names; values stay Claude API ids / Auto.
 */
export function ModelPicker({
  value,
  onChange,
  disabled,
}: {
  value: ModelChoice;
  onChange: (next: ModelChoice) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="space-y-2">
      <legend className="sr-only">AI model</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {OPTIONS.map((opt) => {
          const active = value === opt.id;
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
                  name="ai-model"
                  className="sr-only"
                  checked={active}
                  onChange={() => onChange(opt.id)}
                />
                <span className="text-sm font-semibold">{opt.brand}</span>
              </span>
              <span className="mt-0.5 text-xs text-muted-foreground">{opt.blurb}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
