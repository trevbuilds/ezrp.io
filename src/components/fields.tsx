import { useState, type ReactNode } from "react";

import { useAuth } from "@/lib/auth";

export const box =
  "mt-0.5 w-full min-w-0 rounded-md border border-border bg-white px-2 py-1.5 text-[13.5px] text-foreground";

/** Saved when you leave the box, so typing never fights a redraw. */
export function Field({
  label,
  value,
  rows,
  type = "text",
  hint,
  onSave,
}: {
  label: string;
  value: string;
  rows?: number | undefined;
  type?: "text" | "date" | "number";
  hint?: string | undefined;
  onSave: (v: string) => void;
}) {
  const props = {
    defaultValue: value,
    placeholder: hint ?? `Add ${label.toLowerCase()}`,
    className: box,
    onBlur: (e: { currentTarget: { value: string } }) => {
      const v = e.currentTarget.value.trim();
      if (v !== value) onSave(v);
    },
  };
  return (
    <label className="block min-w-0 text-[12px] text-muted-foreground">
      {label}
      {rows ? (
        <textarea key={value} {...props} rows={rows} />
      ) : (
        <input key={value} {...props} type={type} />
      )}
    </label>
  );
}

export function Pick({
  label,
  value,
  options,
  empty,
  onSave,
}: {
  label: string;
  value: string;
  options: readonly (readonly [string, string])[];
  /** What an unset value reads as. Missing when there is always a value. */
  empty?: string | undefined;
  onSave: (v: string) => void;
}) {
  return (
    <label className="block min-w-0 text-[12px] text-muted-foreground">
      {label}
      <select className={box} value={value} onChange={(e) => onSave(e.target.value)}>
        {(empty || !options.some(([v]) => v === value)) && (
          <option value="">{empty ?? "Choose"}</option>
        )}
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

/** A filter pill with a count. */
export function Chip({
  on,
  onClick,
  n,
  children,
}: {
  on: boolean;
  onClick: () => void;
  n?: number;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-[13px] font-medium ${
        on
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-white text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
      {n !== undefined && <span className="ml-1.5 font-mono text-[11px] opacity-70">{n}</span>}
    </button>
  );
}

let typed = "";

/** Who is agreeing something: the signed-in person, or the name they type. */
export function useSigner() {
  const auth = useAuth();
  const known = auth.status === "signed-in" ? (auth.name ?? auth.email ?? "") : "";
  const [name, set] = useState(typed || known);
  return {
    name: name || known,
    setName: (v: string) => {
      typed = v;
      set(v);
    },
  };
}

export function SignerBox({
  name,
  setName,
  label = "Agreed by",
}: {
  name: string;
  setName: (v: string) => void;
  label?: string;
}) {
  return (
    <label className="flex min-w-0 items-center gap-2 text-[13px] text-muted-foreground">
      <span className="shrink-0">{label}</span>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Name of the person agreeing"
        className="w-52 min-w-0 rounded-md border border-border bg-white px-2 py-1 text-[13px] text-foreground"
      />
    </label>
  );
}
