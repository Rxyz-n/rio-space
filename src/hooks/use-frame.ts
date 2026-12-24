import { useEffect, useMemo, useState } from "preact/hooks";

import type { Border, Four } from "@/model/types";
import { decodeFrame, framePicture, imageUrl } from "@/services/images";
import { useImage } from "./use-image";

/** The picture of a frame, see framePicture. Keeps the last one until a new one can be drawn at once, or the frame would blink while the radius changes. */
export function useFrame(border: Border, radius: Four | null) {
  useImage(border.image);
  const loaded = imageUrl(border.image);
  const next = useMemo(
    () => framePicture(border, radius),
    [border, radius, loaded],
  );
  const [drawn, setDrawn] = useState(next);
  const ready = drawn.url === next.url;
  useEffect(() => {
    if (ready) return;
    let active = true;
    decodeFrame(next.url)
      // A broken file: nothing better to wait for.
      .catch(() => {})
      .then(() => active && setDrawn(next));
    return () => {
      active = false;
    };
  }, [next, ready]);
  return ready ? next : drawn;
}
