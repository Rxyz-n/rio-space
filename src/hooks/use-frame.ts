import { useEffect, useMemo, useState } from "preact/hooks";

import type { Border, Four } from "@/model/types";
import {
  decodeFrame,
  framePicture,
  imageUrl,
  loadImage,
} from "@/services/images";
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
    const load = async () => {
      // Without its image yet, a frame would draw as a plain border.
      await loadImage(border.image);
      const picture = framePicture(border, radius);
      // A broken file: nothing better to wait for.
      await decodeFrame(picture.url).catch(() => {});
      if (active) setDrawn(picture);
    };
    load();
    return () => {
      active = false;
    };
  }, [next, ready]);
  return ready ? next : drawn;
}
