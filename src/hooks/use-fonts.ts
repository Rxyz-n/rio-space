import { useEffect, useState } from "preact/hooks";

import { readFonts } from "@/services/platform";

/** Read once per tab: the list is the same for every card. */
let fonts: string[] = [];

/** Names of the fonts installed on this computer, in alphabetical order. Empty until they are read, and outside the extension. */
export function useFonts(): string[] {
  const [, setCount] = useState(fonts.length);
  useEffect(() => {
    if (fonts.length) return;
    let active = true;
    readFonts().then((list) => {
      fonts = list;
      if (active) setCount(list.length);
    });
    return () => {
      active = false;
    };
  }, []);
  return fonts;
}
