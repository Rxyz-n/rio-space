import { DARK, LIGHT } from "@/model/constants";
import { shownImageIds } from "@/model/doc";
import { sortStops } from "@/model/gradient";
import type { Fill, PartLook, Rect, Stop, Style } from "@/model/types";

export const FLEX = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
} as const;

const withAlpha = (hex: string, percent: number) =>
  hex +
  Math.round(percent * 2.55)
    .toString(16)
    .padStart(2, "0");

export const px = (r: Rect) => ({
  left: `${r.x}px`,
  top: `${r.y}px`,
  width: `${r.w}px`,
  height: `${r.h}px`,
});

/** Stops as CSS expects them: in order of position. */
export const stopsCss = (stops: Stop[]) =>
  sortStops(stops)
    .map((s) => `${withAlpha(s.color, s.opacity)} ${s.at}%`)
    .join(", ");

/** `url`: image address, only used for image fills. */
export function fillCss(f: Fill, url: string): Record<string, string | number> {
  const opacity = f.opacity / 100;
  if (f.type === "color") return { background: f.color, opacity };
  if (f.type === "gradient") {
    const stops = stopsCss(f.stops);
    const background =
      f.shape === "radial"
        ? `radial-gradient(${stops})`
        : `linear-gradient(${f.angle}deg, ${stops})`;
    return { background, opacity };
  }
  if (!url) return { background: "none", opacity };
  // A blurred image fades at its edges, so this layer spills outside to have them clipped off. Not for "fit", where it would resize the image.
  const spill = f.fit === "fit" ? 0 : 2 * f.blur;
  const place = {
    fill: `${f.x}% ${f.y}% / cover no-repeat`,
    fit: `${f.x}% ${f.y}% / contain no-repeat`,
    tile: `${spill}px ${spill}px / auto repeat`,
  }[f.fit];
  return {
    background: `url("${url}") ${place}`,
    inset: `-${spill}px`,
    filter: f.blur ? `blur(${f.blur}px)` : "none",
    opacity,
  };
}

/** All the fills as one CSS background. "" when there are none to show, or when one is an image, which has to load first. */
export function fillsCss(fills: Fill[]): string {
  if (shownImageIds(fills).length) return "";
  return (
    fills
      .flatMap((f) => {
        if (!f.visible || f.type === "image") return [];
        if (f.type === "color")
          return [`linear-gradient(${withAlpha(f.color, f.opacity)} 0 0)`];
        // A background has no opacity of its own, so it goes into the colors.
        const stops = f.stops.map((s) => ({
          ...s,
          opacity: (s.opacity * f.opacity) / 100,
        }));
        return [`${fillCss({ ...f, stops }, "").background}`];
      })
      // CSS puts the top layer first.
      .reverse()
      .join(", ")
  );
}

/** The sides of a card drawn with a picture of a frame. `url`: '' shows one color instead. */
export function frameCss({ border, radius, opacity }: Style, url: string) {
  const { width, color, ratio, corner, edges } = border;
  // Percentages are of each side: these make the corners square in the image, as they are on the card.
  const x = corner * Math.min(1, 1 / ratio);
  const y = corner * Math.min(1, ratio);
  return {
    opacity: opacity / 100,
    border: `${width}px solid ${color}`,
    borderRadius: radius.map((r) => `${r}px`).join(" "),
    borderImage: url
      ? `url("${url}") ${y}% ${x}% ${edges === "repeat" ? "round" : "stretch"}`
      : "none",
  };
}

/** Whether a color is closer to black, so it is meant for light cards. */
export function isDark(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b < 128;
}

/** For what is around the main part of a drawing, like the rays of a sun. */
const soft = (color: string) => `color-mix(in srgb, ${color} 55%, transparent)`;

const fontCss = (font: string) =>
  `${JSON.stringify(font)}, "Segoe UI", system-ui, sans-serif`;

/** What a part of a widget changes in the text of its card, except for its opacity, valign and trim. */
export const partCss = ({
  font,
  weight,
  color,
  size,
  lineHeight,
  align,
}: Partial<PartLook>): Record<string, string | number> => ({
  ...(font && { fontFamily: fontCss(font) }),
  ...(weight && { fontWeight: weight }),
  ...(color && {
    color,
    "--card-accent": color,
    "--card-accent-soft": soft(color),
  }),
  ...(size && { "--ts": size / 100 }),
  ...(lineHeight && { "--lh": lineHeight / 100 }),
  ...(align && { textAlign: align, alignSelf: FLEX[align] }),
});

export function cardCss(s: Style): Record<string, string | number> {
  const { shadow, text } = s;
  const [top, right, bottom, left] = s.padding;
  return {
    opacity: s.opacity / 100,
    // RgbBorder draws the lights, in the room left here. ImageBorder goes over the fills.
    border:
      s.border.width && (s.border.look === "solid" || s.border.look === "rgb")
        ? `${s.border.width}px solid ${s.border.look === "rgb" ? "transparent" : s.border.color}`
        : "none",
    borderRadius: s.radius.map((r) => `${r}px`).join(" "),
    boxShadow: shadow.opacity
      ? `${shadow.x}px ${shadow.y}px ${shadow.blur}px ${withAlpha(shadow.color, shadow.opacity)}`
      : "none",
    // Blurring washes colors out; the extra saturation brings them back.
    backdropFilter: s.blur ? `blur(${s.blur}px) saturate(1.5)` : "none",
    color: text.color,
    fontFamily: fontCss(text.font),
    fontWeight: text.weight,
    textAlign: text.align,
    "--pt": `${top}px`,
    "--pr": `${right}px`,
    "--pb": `${bottom}px`,
    "--pl": `${left}px`,
    "--ts": text.size / 100,
    // Share of a widget's own color when mixed with the text color. Less on light cards, where bright colors are hard to read.
    "--tint": isDark(text.color) ? "35%" : "70%",
    // Missing until an accent color is chosen: widgets then use their own colors.
    ...(text.accent && {
      "--card-accent": text.accent,
      "--card-accent-soft": soft(text.accent),
      "--on-card-accent": isDark(text.accent) ? LIGHT : DARK,
    }),
    "--lh": text.lineHeight / 100,
    "--ax": FLEX[text.align],
    "--ay": FLEX[text.valign],
  };
}
