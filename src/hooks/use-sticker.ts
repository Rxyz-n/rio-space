import { useMemo } from "preact/hooks";

import { recolor, stickerById, svgColors } from "@/model/stickers";
import type { CardData } from "@/model/types";
import { svgText } from "@/services/images";
import { useImage } from "./use-image";

/** The picture a sticker shows, with its colors changed, and the colors that can be: only an SVG file's. `url`: '' until it has loaded. */
export function useSticker({ file, image, colors }: CardData["sticker"]) {
  const url = useImage(image);
  // An image from the computer has its text once it has loaded, if it is an SVG.
  const svg = image ? svgText(image) : stickerById(file)!.svg;
  // Not on each render: an SVG from the computer can be large.
  const shown = useMemo(() => svg && recolor(svg, colors), [svg, colors]);
  return {
    url: shown || url,
    colors: useMemo(() => (svg ? svgColors(svg) : []), [svg]),
  };
}
