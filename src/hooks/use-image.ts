import { useEffect, useState } from "preact/hooks";

import { imageUrl, loadImage } from "@/services/images";

/** Address to display; '' until it has loaded or when there is no image. */
export function useImage(id: string): string {
  const [, loaded] = useState("");
  useEffect(() => {
    if (!id || imageUrl(id)) return;
    let active = true;
    loadImage(id).then(() => active && loaded(id));
    return () => {
      active = false;
    };
  }, [id]);
  return imageUrl(id);
}
