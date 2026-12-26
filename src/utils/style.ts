import { shownImageIds } from "@/model/doc";
import { sortStops } from "@/model/gradient";
import type {
  Border,
  Bordered,
  Card,
  Fill,
  Four,
  Palette,
  Rect,
  Size,
  Stop,
  Style,
} from "@/model/types";
import { round, svgUrl } from "@/utils";
import { secondaryOf, splitAlpha, toRgb, withAlpha } from "@/utils/color";

const FLEX = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
} as const;

export const px = (r: Rect) => ({
  left: `${r.x}px`,
  top: `${r.y}px`,
  width: `${r.w}px`,
  height: `${r.h}px`,
});

/** The page's palette, for all of its cards, also those of a component. */
export const paletteCss = (p: Palette) => ({
  "--alert": p.alert,
  "--warning": p.warning,
  "--positive": p.positive,
  // For what opens over the page from a card: see PAGE_COLORS.
  "--page-card": splitAlpha(p.card).hex,
  "--page-text": p.text,
  "--page-secondary": secondaryOf(p.secondary, p.text),
  "--page-accent": p.accent,
});

/** Stops as CSS expects them: in order of position. */
export const stopsCss = (stops: Stop[]) =>
  sortStops(stops)
    .map((s) => `${withAlpha(s.color, s.opacity)} ${s.at}%`)
    .join(", ");

/** An SVG drawing as large as what it is the background of. */
const cover = (body: string) =>
  `url("${svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='100%' height='100%'>${body}</svg>`)}") 0 0 / 100% 100%`;

/** Dots as in print, smaller and smaller from the bottom right corner to the middle. The dots are soft, and faded by a gradient; only what is still dense enough is kept, with a sharp edge. */
function halftone(color: string, k: number) {
  const cell = 7 * k;
  return cover(
    `<defs><radialGradient id='d'><stop/><stop offset='1' stop-opacity='0'/></radialGradient><linearGradient id='g' x1='1' y1='1' x2='.55' y2='.4'><stop/><stop offset='.62' stop-opacity='0'/></linearGradient><mask id='m' style='mask-type:alpha'><rect width='100%' height='100%' fill='url(#g)'/></mask><pattern id='p' width='${cell}' height='${cell}' patternUnits='userSpaceOnUse' patternTransform='rotate(45)'><circle cx='${cell / 2}' cy='${cell / 2}' r='${cell * 0.72}' fill='url(#d)'/></pattern><filter id='f' x='0' y='0' width='100%' height='100%'><feComponentTransfer result='a'><feFuncA type='linear' slope='9' intercept='-2.4'/></feComponentTransfer><feFlood flood-color='${color}'/><feComposite in2='a' operator='in'/></filter></defs><g filter='url(#f)'><rect width='100%' height='100%' fill='url(#p)' mask='url(#m)'/></g>`,
  );
}

/** Lines that run from the edges to the middle, as around something fast in a comic. The middle stays free. */
function speedLines(color: string, k: number) {
  const count = Math.max(8, Math.round(84 / k));
  /** From 0 to 1, always the same for the same line. */
  const any = (n: number) => Math.abs(Math.sin(n * 127.1) * 43758.5) % 1;
  const lines = Array.from({ length: count }, (_, i) => {
    const angle = ((i + 0.7 * any(i)) / count) * 2 * Math.PI;
    const half = ((0.1 + 0.3 * any(i + 0.5)) / count) * Math.PI;
    const at = (a: number, r: number) =>
      `${round(Math.cos(a) * r)} ${round(Math.sin(a) * r)}`;
    return `M${at(angle, 37 + 13 * any(i + 0.25))}L${at(angle - half, 80)}L${at(angle + half, 80)}Z`;
  });
  return cover(
    `<svg viewBox='-50 -50 100 100' preserveAspectRatio='xMidYMid slice'><path fill='${color}' d='${lines.join("")}'/></svg>`,
  );
}

/** A pattern as a CSS background, its color at `alpha`, from 0 to 1. */
export function patternCss(
  { pattern, color, scale }: Extract<Fill, { type: "pattern" }>,
  alpha = 1,
): string {
  const px = (n: number) => `${Math.round(n * scale) / 100}px`;
  const c = withAlpha(color, alpha * 100);
  if (pattern === "dots") {
    const dot = `radial-gradient(circle, ${c} 0 ${px(1.1)}, transparent ${px(1.6)})`;
    const size = `${px(5)} ${px(5)}`;
    // Two grids, the second shifted by half a step, so the dots sit diagonally.
    return `${dot} 0 0 / ${size}, ${dot} ${px(2.5)} ${px(2.5)} / ${size}`;
  }
  if (pattern === "lines")
    return `repeating-linear-gradient(135deg, ${c} 0 ${px(1)}, transparent ${px(1)} ${px(4)})`;
  if (pattern === "scan")
    return `repeating-linear-gradient(${c} 0 ${px(1)}, transparent ${px(1)} ${px(3)})`;
  if (pattern === "grid") {
    // Large squares have thicker lines, but far less than their size: a sheet with both looks like graph paper.
    const line = `${Math.max(1, scale / 200)}px`;
    const size = `${px(12)} ${px(12)}`;
    return `linear-gradient(${c} 0 ${line}, transparent ${line}) 0 0 / ${size}, linear-gradient(90deg, ${c} 0 ${line}, transparent ${line}) 0 0 / ${size}`;
  }
  if (pattern === "halftone") return halftone(c, scale / 100);
  if (pattern === "speed") return speedLines(c, scale / 100);
  // Noise in the pattern's color, with only its denser part kept, so it looks like grains.
  const [r, g, b] = toRgb(color).map((n) => n / 255);
  const opacity = (alpha * splitAlpha(color).alpha) / 100;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 0 0 0 2.2 -.75'/></filter><rect width='100%' height='100%' filter='url(#n)' opacity='${opacity}'/></svg>`;
  return `url("${svgUrl(svg)}") 0 0 / ${px(240)} ${px(240)}`;
}

/** `url`: image address, only used for image fills. */
export function fillCss(f: Fill, url: string): Record<string, string | number> {
  const opacity = f.opacity / 100;
  if (f.type === "color") return { background: f.color, opacity };
  if (f.type === "pattern") return { background: patternCss(f), opacity };
  if (f.type === "gradient") {
    const stops = stopsCss(f.stops);
    const background =
      f.shape === "radial"
        ? `radial-gradient(${stops})`
        : `linear-gradient(${f.angle}deg, ${stops})`;
    return { background, opacity };
  }
  if (!url) return { background: "none", opacity };
  // Smaller than the card, "fill" would no longer cover it.
  const k = (f.fit === "fill" ? Math.max(100, f.scale) : f.scale) / 100;
  // A blurred image fades at its edges, so this layer spills outside to have them clipped off. Not for "fit", where it would resize the image.
  const spill = f.fit === "fit" ? 0 : 2 * f.blur;
  const place = {
    fill: `${f.x}% ${f.y}% / cover no-repeat`,
    fit: `${f.x}% ${f.y}% / contain no-repeat`,
    tile: `${spill / k}px ${spill / k}px / auto repeat`,
  }[f.fit];
  const filter = [
    // Scaling the layer scales its blur too.
    f.blur && `blur(${f.blur / k}px)`,
    f.contrast !== 100 && `contrast(${f.contrast}%)`,
  ].filter(Boolean);
  const css: Record<string, string | number> = {
    background: `url("${url}") ${place}`,
    inset: `-${spill}px`,
    filter: filter.join(" ") || "none",
    opacity,
  };
  if (k === 1) return css;
  if (f.fit !== "tile")
    return {
      ...css,
      transform: `scale(${k})`,
      transformOrigin: `${f.x}% ${f.y}%`,
    };
  // Tiles have their own size: the layer is drawn smaller by the same amount, then scaled from its corner to cover the card again.
  // 100% is the card's width for one, its height for the other.
  const side = `calc((100% + ${2 * spill}px) / ${k})`;
  return {
    ...css,
    inset: `-${spill}px auto auto -${spill}px`,
    width: side,
    height: side,
    transform: `scale(${k})`,
    transformOrigin: "0 0",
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
        if (f.type === "pattern") return [patternCss(f, f.opacity / 100)];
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
function frameImage({ width, ratio, corner, edges }: Border, url: string) {
  // Percentages are of each side: these make the corners square in the image, as they are on the card.
  const x = corner * Math.min(1, 1 / ratio);
  const y = corner * Math.min(1, ratio);
  return `url("${url}") ${y}% ${x}% / ${width}px ${edges === "repeat" ? "round" : "stretch"}`;
}

/** The sides of a card drawn with a picture of a frame. `url`: '' shows one color instead. */
export function frameCss({ border, radius, opacity }: Bordered, url: string) {
  const base = {
    opacity: opacity / 100,
    borderRadius: radius.map((r) => `${r}px`).join(" "),
  };
  return url
    ? { ...base, borderImage: frameImage(border, url) }
    : { ...base, border: `${border.width}px solid ${border.color}` };
}

/** A color over the picture of a frame, cut to its shape. "color" blending keeps how light each part is, so whites stay white. null: not tinted. */
export function tintCss({ border, opacity }: Bordered, url: string) {
  if (!url || !border.tint) return null;
  return {
    opacity: opacity / 100,
    background: border.tint,
    mixBlendMode: "color",
    // Chrome doesn't have mask-border yet.
    WebkitMaskBoxImage: frameImage(border, url),
  };
}

const SIDES = ["top", "right", "bottom", "left"] as const;

/** How far borders push what is inside them in, on each side: top, right, bottom, left. They overlap, so the widest on a side counts. */
export function borderRoom(borders: Border[]): Four {
  const room: Four = [0, 0, 0, 0];
  for (const { look, width, inset, side, visible } of borders) {
    if (!visible) continue;
    const n = look === "image" ? (width * inset) / 100 : width;
    SIDES.forEach((s, i) => {
      if (look === "image" || side === "all" || side === s)
        room[i] = Math.max(room[i], n);
    });
  }
  return room;
}

/** How tall a card's label is, px. What the card shows starts below it. */
export const labelRoom = ({ label, style }: Pick<Card, "label" | "style">) =>
  label.title || label.tag ? Math.round((32 * style.text.size) / 100) : 0;

/** The room left inside borders. */
export function insideBorder({ W, H }: Size, borders: Border[]): Size {
  const [top, right, bottom, left] = borderRoom(borders);
  return { W: W - left - right, H: H - top - bottom };
}

/** The --soft level in %, for what can't read CSS variables: see base.css. */
export const SOFT = 16;

/** `s`: with its colors taken from the page's, see withPalette. `cut`: whether the card has an outline of its own, from its cuts or a slanted marquee. */
export function cardCss(
  s: Style,
  cut = s.cuts.length > 0,
): Record<string, string | number> {
  const { text } = s;
  const [top, right, bottom, left] = s.padding;
  // A cut card has its drop shadows drawn along its outline instead: see DropShadow. Borders go over the card, see BorderLayer.
  return {
    opacity: s.opacity / 100,
    borderRadius: s.radius.map((r) => `${r}px`).join(" "),
    // CSS puts the top shadow first.
    boxShadow:
      (!cut &&
        s.shadows
          .flatMap((d) =>
            d.type === "drop" && d.visible
              ? [
                  `${d.x}px ${d.y}px ${d.blur}px ${withAlpha(d.color, d.opacity)}`,
                ]
              : [],
          )
          .reverse()
          .join(", ")) ||
      "none",
    // Blurring washes colors out; the extra saturation brings them back.
    backdropFilter: s.blur ? `blur(${s.blur}px) saturate(1.5)` : "none",
    color: text.color,
    fontFamily: `${JSON.stringify(text.font)}, "Segoe UI", system-ui, sans-serif`,
    fontWeight: text.weight,
    // Under the letters, so only the outer half shows. Widgets' text takes it, and marquee phrases change it.
    WebkitTextStrokeWidth: `${text.outline * 2}px`,
    WebkitTextStrokeColor: text.outlineColor,
    paintOrder: "stroke fill",
    textAlign: text.align,
    "--pt": `${top}px`,
    "--pr": `${right}px`,
    "--pb": `${bottom}px`,
    "--pl": `${left}px`,
    // "initial" is as good as missing, for widgets to use their own, but keeps a Group's from its cards.
    "--gx": s.gapX === null ? "initial" : `${s.gapX}px`,
    "--gy": s.gapY === null ? "initial" : `${s.gapY}px`,
    "--ts": text.size / 100,
    // Mixed with transparent, so the color space makes no difference.
    "--secondary":
      text.secondary || `color-mix(in srgb, ${text.color} 70%, transparent)`,
    "--card-accent": text.accent,
    "--lh": text.lineHeight / 100,
    // As good as missing while off: see TRIMMED.
    "--trim": text.trim ? "trim-both cap alphabetic" : "initial",
    "--ax": FLEX[text.align],
    "--ay": FLEX[text.valign],
  };
}
