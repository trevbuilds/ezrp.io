import { useEffect, useState } from "react";

import { editLog } from "@/lib/import/activity";

/**
 * Logs typed edits once each. Call `note` as a field changes and put `commit`
 * on the container's onBlur; leaving the page commits whatever is left.
 */
export function useEditLog() {
  const [log] = useState(editLog);
  useEffect(() => () => log.commit(), [log]);
  return log;
}
