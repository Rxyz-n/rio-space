import { useMemo } from "preact/hooks";

import { RIO, recolorRio, rioParts } from "@/model/rio";
import { recolor, stickerById, svgColors } from "@/model/stickers";
import type { CardData } from "@/model/types";
import { svgText } from "@/services/images";
import { svgUrl } from "@/utils";
import { useImage } from "./use-image";

/** The picture a sticker shows, with its colors changed, and the colors that can be: only an SVG file's, with a name for the parts of Rio. `url`: '' until it has loaded. */
export function useSticker({ file, image, colors }: CardData["sticker"]) {
  const url = useImage(image);
  // An image from the computer has its text once it has loaded, if it is an SVG.
  const svg = image ? svgText(image) : stickerById(file)!.svg;
  // Not on each render: an SVG from the computer can be large.
  const rio = RIO.has(image);
  const shown = useMemo(
    () => svg && svgUrl((rio ? recolorRio : recolor)(svg, colors)),
    [svg, rio, colors],
  );
  return {
    url: shown || url,
    colors: useMemo((): { name?: string; color: string }[] => {
      if (!svg) return [];
      return rio ? rioParts(svg) : svgColors(svg).map((color) => ({ color }));
    }, [svg, rio]),
  };
}
