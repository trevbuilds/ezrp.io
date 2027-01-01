/** Says which of the two a map is, in the colour of that map's lane headers. */
export function StatePill({ state }: { state: "current" | "future" }) {
  return (
    <span
      className={`inline-block shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold text-[#0f2a20] ${
        state === "current"
          ? "border-[#54b534] bg-[#b4dd7a] dark:bg-[#b4dd7a]"
          : "border-[#3672b9] bg-[#b9d5f7] dark:bg-[#b9d5f7]"
      }`}
    >
      {state === "current" ? "Current state" : "Future state"}
    </span>
  );
}
