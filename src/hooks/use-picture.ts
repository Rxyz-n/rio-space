import { useEffect, useState } from "preact/hooks";

import { decodeImages, imageUrl, loadImage } from "@/services/images";

/** An image that is ready to be drawn at once, so it can fade in. `url`: null until then, "" when it can't be read. `late`: it had to be loaded first. The id must not change. */
export function usePicture(id: string) {
  const [loaded] = useState(() => imageUrl(id));
  const [url, setUrl] = useState<string | null>(loaded || null);
  useEffect(() => {
    if (loaded) return;
    let active = true;
    loadImage(id)
      .then(() => decodeImages([id]))
      .then(() => active && setUrl(imageUrl(id)));
    return () => {
      active = false;
    };
  }, []);
  return { url, late: !loaded };
}
