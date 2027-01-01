import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { formatAdminWhen } from "@/lib/admin";
import {
  AI_TASK_TYPES,
  AVAILABLE_MODELS,
  MODEL_BRANDS,
  autoModelFor,
  brandWithUnderlying,
  type AiModelConfig,
  type AiModelStrategy,
  type AiTaskType,
  type AvailableModel,
} from "@/lib/ai-model";

export const Route = createFileRoute("/admin/models")({
  head: () => ({
    meta: [{ title: "Models — Admin — EZRP" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminModelsPage,
});

const TASK_LABELS: Record<AiTaskType, string> = {
  default: "Default (fallback)",
  map: "Maps",
  outline: "Outlines",
  harvest: "Harvest classify",
  chat: "Chat draft / steer",
  "read-file": "File / OCR read",
  org: "Organisation guess",
  scope: "Scope",
  gotchas: "Gotchas",
  "gotcha-sources": "Gotcha source check",
  impact: "Impact assessment",
  "gap-close": "Gap close",
  plan: "Plan",
  connects: "Integrations",
  registers: "Data and report registers",
  tests: "Test scenarios",
  blueprint: "Blueprint",
  future: "Future state map",
  paper: "Programme document",
  benefits: "Benefits",
  lessons: "Library lessons",
  "multi-doc": "Multi-doc synthesis",
};

function AdminModelsPage() {
  const [config, setConfig] = useState<AiModelConfig | null>(null);
  const [strategy, setStrategy] = useState<AiModelStrategy>("auto");
  const [byTask, setByTask] = useState<Partial<Record<AiTaskType, AvailableModel>>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { getAdminAiModelConfig } = await import("@/lib/admin.functions");
      const next = await getAdminAiModelConfig();
      setConfig(next);
      setStrategy(next.strategy);
      setByTask({ ...next.byTask });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load model settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const { saveAdminAiModelConfig } = await import("@/lib/admin.functions");
      const next = await saveAdminAiModelConfig({ data: { strategy, byTask } });
      setConfig(next);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-medium">Models</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Site defaults when a person picks Auto. Brands map to Claude ids:{" "}
          {AVAILABLE_MODELS.map((m, i) => (
            <span key={m}>
              {i ? ", " : ""}
              <span className="font-medium text-foreground">{MODEL_BRANDS[m].brand}</span>{" "}
              <span className="font-mono text-[11px]">{m}</span>
            </span>
          ))}
          . Env vars still override.
        </p>
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <section className="rounded-xl border border-border bg-white p-3.5">
        <h3 className="text-sm font-semibold">Strategy</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {(
            [
              { id: "auto", label: "Auto", note: "Cost vs quality by task" },
              { id: "manual", label: "Manual", note: "Pick per task type" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStrategy(opt.id)}
              className={`rounded-lg border px-3 py-2 text-left text-sm ${
                strategy === opt.id
                  ? "border-[oklch(0.19_0.03_165)] bg-[oklch(0.97_0.006_165)]"
                  : "border-border"
              }`}
            >
              <span className="font-semibold">{opt.label}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{opt.note}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-white p-3.5">
        <h3 className="text-sm font-semibold">
          {strategy === "auto" ? "Auto picks (preview)" : "Per-task defaults"}
        </h3>
        <ul className="mt-3 divide-y divide-border">
          {AI_TASK_TYPES.map((task) => {
            const auto = autoModelFor(task === "default" ? "map" : task);
            const value = byTask[task] ?? auto;
            return (
              <li
                key={task}
                className="flex flex-col gap-1 py-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-medium">{TASK_LABELS[task]}</p>
                  <p className="text-xs text-muted-foreground">
                    Auto → {brandWithUnderlying(auto)}
                  </p>
                </div>
                {strategy === "manual" ? (
                  <select
                    className="rounded-md border border-border px-2 py-1.5 text-sm"
                    value={value}
                    onChange={(e) =>
                      setByTask((prev) => ({
                        ...prev,
                        [task]: e.target.value as AvailableModel,
                      }))
                    }
                  >
                    {AVAILABLE_MODELS.map((m) => (
                      <option key={m} value={m}>
                        {MODEL_BRANDS[m].brand} · {m}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="font-mono text-xs text-muted-foreground sm:text-sm">
                    {brandWithUnderlying(auto)}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={() => void save()} disabled={saving}>
          {saving ? "Saving…" : "Save defaults"}
        </Button>
        {saved ? <span className="text-sm text-muted-foreground">Saved</span> : null}
        {config?.updatedAt ? (
          <span className="text-xs text-muted-foreground">
            Last saved {formatAdminWhen(config.updatedAt)} · source {config.source}
          </span>
        ) : null}
      </div>
    </div>
  );
}
