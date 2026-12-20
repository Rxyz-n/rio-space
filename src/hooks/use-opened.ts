import { useEffect, useState } from "preact/hooks";

import { loadUi, saveUi } from "@/services/platform";

/** How many times a card was opened before, in any tab. */
export function useOpened(id: string): number {
  const key = `pictures.${id}`;
  const [opened] = useState(() => loadUi(key, 0));
  useEffect(() => saveUi(key, opened + 1), []);
  return opened;
}
