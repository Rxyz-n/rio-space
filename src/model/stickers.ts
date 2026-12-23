/** A sticker that comes with the app, read from its file. */
export interface Sticker {
  /** Name of its file. Saved in cards. */
  id: string;
  name: string;
  svg: string;
  /** Width divided by height, from its viewBox. */
  ratio: number;
}

/** The stickers, as SVG text by path. */
const FILES = import.meta.glob<string>("../assets/stickers/*.svg", {
  eager: true,
  query: "?raw",
  import: "default",
});

/** A color written in a file. Not a link to a part of it with a name like one, as in url(#facade) or href="#beaded". */
const HEX = /(?<!url\(["']?|href=["'])#[\da-f]{6}\b/gi;

/** Every color an SVG file has that can be changed, "#rrggbb", in the order they first appear. */
export const svgColors = (svg: string) => [
  ...new Set(svg.match(HEX)?.map((c) => c.toLowerCase())),
];

/** Every sticker in assets/stickers. */
export const STICKERS: Sticker[] = Object.entries(FILES).map(([file, svg]) => {
  const [, , w, h] = (svg.match(/viewBox="([^"]+)/)?.[1] ?? "")
    .split(/[\s,]+/)
    .map(Number);
  return {
    id: file.slice(file.lastIndexOf("/") + 1, -".svg".length),
    name: svg.match(/<title>([^<]+)/)?.[1] ?? "",
    svg,
    ratio: w / h,
  };
});

/** Id → name of every sticker. */
export const STICKER_NAMES: Record<string, string> = Object.fromEntries(
  STICKERS.map((s) => [s.id, s.name]),
);

export const stickerById = (id: string) => STICKERS.find((s) => s.id === id);

/** Address of an SVG file's picture with some of its colors changed. `colors`: a color of the file → the one shown instead, "#rrggbb" or "#rrggbbaa". */
export function recolor(svg: string, colors: Record<string, string>) {
  const shown = svg.replace(HEX, (c) => colors[c.toLowerCase()] ?? c);
  return `data:image/svg+xml,${encodeURIComponent(shown)}`;
}
