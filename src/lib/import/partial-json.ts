/**
 * Parses JSON that is still streaming in. Cuts the text back to the last
 * point where a value finished (a comma between items, or a container
 * opening or closing) and closes whatever is still open, so a half-written
 * map can be drawn with every complete step and nothing half-made.
 */
export function parsePartialJson<T = unknown>(text: string): T | null {
  const stack: string[] = [];
  let inString = false;
  let escaped = false;
  let safeAt = -1;
  let safeStack: string[] = [];

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{" || ch === "[") {
      stack.push(ch === "{" ? "}" : "]");
      safeAt = i + 1;
      safeStack = [...stack];
    } else if (ch === "}" || ch === "]") {
      stack.pop();
      safeAt = i + 1;
      safeStack = [...stack];
    } else if (ch === ",") {
      safeAt = i;
      safeStack = [...stack];
    }
  }

  if (safeAt < 0) return null;
  const candidate = text.slice(0, safeAt) + [...safeStack].reverse().join("");
  try {
    return JSON.parse(candidate) as T;
  } catch {
    return null;
  }
}
