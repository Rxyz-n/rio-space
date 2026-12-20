import { useEffect, useState } from "preact/hooks";

import { shownImageIds } from "@/model/doc";
import type { Fill } from "@/model/types";
import { decodeImages, isDecoded } from "@/services/images";
import { clsx } from "@/utils";
import { Fills } from "./fills";

interface Props {
  fills: Fill[];
}

/** The frame's fills. Large images take a while to decode: until then the page stays dark, then the background fades in. After switching pages they are ready from the start, and fade in with the whole page. */
export function Background({ fills }: Props) {
  const [late] = useState(() =>
    shownImageIds(fills).filter((id) => !isDecoded(id)),
  );
  const [ready, setReady] = useState(!late.length);
  useEffect(() => {
    if (ready) return;
    let active = true;
    decodeImages(late).then(() => active && setReady(true));
    return () => {
      active = false;
    };
  }, []);
  if (!ready) return null;
  return (
    // Only a background that had to wait for its images fades in; any other is drawn at once.
    <div class={clsx("absolute inset-0", late.length > 0 && "fade-in")}>
      <Fills fills={fills} />
    </div>
  );
}
