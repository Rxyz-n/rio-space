import { DARK, LIGHT } from "@/model/constants";
import { shownImageIds } from "@/model/doc";
import { sortStops } from "@/model/gradient";
import type { Fill, Rect, Stop, Style } from "@/model/types";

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

/** The picture of a frame as CSS: its corners, width and sides. The width goes to the picture, not to a border: on a card too small for it, CSS scales the picture down, where a border would make the frame overflow. */
function frameImage(
  { width, ratio, corner, edges }: Style["border"],
  url: string,
) {
  // Percentages are of each side: these make the corners square in the image, as they are on the card.
  const x = corner * Math.min(1, 1 / ratio);
  const y = corner * Math.min(1, ratio);
  return `url("${url}") ${y}% ${x}% / ${width}px ${edges === "repeat" ? "round" : "stretch"}`;
}

/** The sides of a card drawn with a picture of a frame. `url`: '' shows one color instead. */
export function frameCss({ border, radius, opacity }: Style, url: string) {
  const base = {
    opacity: opacity / 100,
    borderRadius: radius.map((r) => `${r}px`).join(" "),
  };
  return url
    ? { ...base, borderImage: frameImage(border, url) }
    : { ...base, border: `${border.width}px solid ${border.color}` };
}

/** A color over the picture of a frame, cut to its shape. "color" blending keeps how light each part is, so whites stay white. null: not tinted. */
export function tintCss({ border, opacity }: Style, url: string) {
  if (!url || !border.tint) return null;
  return {
    opacity: opacity / 100,
    background: border.tint,
    mixBlendMode: "color",
    // Chrome doesn't have mask-border yet.
    WebkitMaskBoxImage: frameImage(border, url),
  };
}

/** Whether a color is closer to black, so it is meant for light cards. */
export function isDark(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b < 128;
}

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
    fontFamily: `${JSON.stringify(text.font)}, "Segoe UI", system-ui, sans-serif`,
    fontWeight: text.weight,
    textAlign: text.align,
    "--pt": `${top}px`,
    "--pr": `${right}px`,
    "--pb": `${bottom}px`,
    "--pl": `${left}px`,
    // Missing while automatic: widgets then use their own.
    ...(s.gapX !== null && { "--gx": `${s.gapX}px` }),
    ...(s.gapY !== null && { "--gy": `${s.gapY}px` }),
    "--ts": text.size / 100,
    // Share of a widget's own color when mixed with the text color. Less on light cards, where bright colors are hard to read.
    "--tint": isDark(text.color) ? "35%" : "70%",
    // Missing until an accent color is chosen: widgets then use their own colors.
    ...(text.accent && {
      "--card-accent": text.accent,
      // For what is around the main part of a drawing, like the rays of a sun.
      "--card-accent-soft": `color-mix(in srgb, ${text.accent} 55%, transparent)`,
      "--on-card-accent": isDark(text.accent) ? LIGHT : DARK,
    }),
    "--lh": text.lineHeight / 100,
    "--ax": FLEX[text.align],
    "--ay": FLEX[text.valign],
  };
}
