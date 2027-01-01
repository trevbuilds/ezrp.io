/**
 * The maps' open questions, sorted by what they ask about. Worked out from the
 * wording, so maps already drawn are grouped too and no AI call is needed.
 */

// Tried in this order: the first that fits wins.
const RULES: [string, RegExp][] = [
  [
    "Volumes and timing",
    /^how (many|much|often)\b|\b(on )?(which|what) day\b|\bcut-off\b|^when is\b|\bhow (long|soon)\b/i,
  ],
  [
    "Exceptions and fixes",
    /^what happens (when|if)\b|\bwhat happens (to (other|a (capital|requisition|payment)))|\bbounce|\bmissing\b|\b(is|are) lost\b|\b(is|are) wrong\b|\bwrong goods\b|\bout by\b|\b(doesn't|don't|isn't|not) (match|registered)|\brefused\b|\burgent|\bqueried\b|\bcorrected\b|\bdisput/i,
  ],
  [
    "Approvals and limits",
    /\bapprov|\bsigns? (it )?off\b|\bsign-off\b|\blimit\b|\bdelegat|\bsignator|\bauthoris|\baward\b|\bgo(es)? to a (manager|director)\b|\ballowed\b/i,
  ],
  [
    "Checks and controls",
    /\bcheck|\breview|\bverif|\bconfirm|\bsecond person\b|\bchase|\blooks? at\b|\bfraud\b/i,
  ],
  [
    "Systems and records",
    /\b(kept|keeps?|stored|recorded|attached|keyed|entered|linked|spreadsheet|system|file|mailbox|report)\b|^where\b|^how (does|do) .*\b(get|reach|know|pass)\b/i,
  ],
  ["People and handovers", /^who\b|\bwho (is|are|does|do)\b/i],
];
const REST = "How the work runs";

const ORDER = [
  "Approvals and limits",
  "Checks and controls",
  "People and handovers",
  "Exceptions and fixes",
  "Systems and records",
  "Volumes and timing",
  REST,
];

export function questionCategory(text: string): string {
  return RULES.find(([, fits]) => fits.test(text.trim()))?.[0] ?? REST;
}

/** Items under their category, categories in a fixed order, empty ones left out. */
export function byCategory<T>(
  items: T[],
  text: (item: T) => string,
): { category: string; items: T[] }[] {
  return ORDER.map((category) => ({
    category,
    items: items.filter((item) => questionCategory(text(item)) === category),
  })).filter((g) => g.items.length);
}
