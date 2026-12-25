import { svgFileName } from "@/utils";
import { FORMATS, joinAlpha, splitAlpha } from "@/utils/color";
import { HEX } from "./stickers";

/** Addresses of the files of the Rio stickers, by path. */
const FILES = import.meta.glob<string>("../assets/rio/*.svg", {
  eager: true,
  query: "?url",
  import: "default",
});

/** The stickers of Rio, by image id. A card has them as an image, not as a `file`: they are too heavy to load with the app. */
export const RIO = new Map(
  Object.entries(FILES).map(([file, url]) => {
    const mood = svgFileName(file);
    const name = mood[0].toUpperCase() + mood.slice(1);
    return [`rio-${mood}`, { name, url }];
  }),
);

/** What can change color in the Rio stickers, by the class its shapes and gradients have in the files, and its main color, the same in every file. A card saves the new color under the main one. */
const RIO_PARTS = {
  hair: { name: "Hair", color: "#fee3aa" },
  clothes: { name: "Clothes", color: "#4f4a55" },
};

/** The parts a Rio sticker has: not all show her clothes. */
export const rioParts = (svg: string) =>
  Object.entries(RIO_PARTS).flatMap(([part, look]) =>
    svg.includes(`class="${part}"`) ? [look] : [],
  );

/** The shade of `to` that is to it what `shade` is to `main`: as much darker and more saturated, in the hue of `to`. */
function shadeOf(to: string, shade: string, main: string) {
  const { hex, alpha } = splitAlpha(to);
  const [[h, s, b], [, s1, b1], [, s0, b0]] = [hex, shade, main].map(
    FORMATS.hsb.from,
  );
  const shown = [h, Math.min(100, (s * s1) / s0), (b * b1) / b0];
  return joinAlpha(FORMATS.hsb.to(shown), alpha);
}

/** The same as `recolor` for a Rio sticker: every shade of a part follows the part's color. */
export function recolorRio(svg: string, colors: Record<string, string>) {
  return svg.replace(
    /<[^>]* class="(hair|clothes)"[^>]*>/g,
    (tag, part: keyof typeof RIO_PARTS) => {
      const main = RIO_PARTS[part].color;
      const to = colors[main];
      return to ? tag.replace(HEX, (c) => shadeOf(to, c, main)) : tag;
    },
  );
}
