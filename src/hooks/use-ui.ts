import { useState } from "preact/hooks";

import { loadUi, saveUi } from "@/services/platform";

/** State of the editing UI, remembered on this machine only. */
export function useUi<T>(key: string, fallback: T): [T, (value: T) => void] {
  const [value, setValue] = useState(() => loadUi(key, fallback));
  return [
    value,
    (next) => {
      setValue(next);
      saveUi(key, next);
    },
  ];
}
