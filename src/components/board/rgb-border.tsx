import { loopStops } from "@/model/gradient";
import type { Bordered, BorderSide, Style } from "@/model/types";
import { clsx } from "@/utils";
import { stopsCss } from "@/utils/style";

/** Extra width of the blurred lights, or a thin border would barely glow. */
const GLOW = 14;

/** Where the bar is, the size its thickness sets, and the direction its colors run. */
const BAR: Record<
  BorderSide,
  { place: string; size: "width" | "height"; angle: number }
> = {
  top: { place: "inset-x-0 top-0", size: "height", angle: 90 },
  right: { place: "inset-y-0 right-0", size: "width", angle: 180 },
  bottom: { place: "inset-x-0 bottom-0", size: "height", angle: 90 },
  left: { place: "inset-y-0 left-0", size: "width", angle: 180 },
};

/** A cut card's outline, from cutPath, and its size. */
export interface Outline {
  path: string;
  /** The side the RGB bar is on, from sidePath. */
  side: string;
  w: number;
  h: number;
}

/** A line `width` × 2 px wide along `path`, as an image to mask with. Clipped to the outline, its inner half is left. */
const lineMask = (path: string, { w, h }: Outline, width: number) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path d="${path}" fill="none" stroke="#111215" stroke-width="${width * 2}"/></svg>`,
  )}")`;

interface BarProps {
  border: Style["border"];
  /** Extra thickness. */
  extra?: number;
  /** Set when the card is cut: the lights follow its outline. */
  outline?: Outline;
}

/** Lights along one side of a card. */
export function RgbBar({ border, extra = 0, outline }: BarProps) {
  const { place, size, angle } = BAR[border.side];
  const colors = `linear-gradient(${angle}deg, ${stopsCss(border.stops)})`;
  if (outline)
    return (
      <div
        class="pointer-events-none absolute inset-0"
        style={{
          background: colors,
          mask: lineMask(outline.side, outline, border.width + extra),
          clipPath: `path("${outline.path}")`,
        }}
      />
    );
  return (
    <div
      class={clsx("pointer-events-none absolute", place)}
      style={{
        [size]: `${border.width + extra}px`,
        background: colors,
      }}
    />
  );
}

interface RingProps {
  card: Bordered;
  /** Extra width. */
  extra?: number;
  /** Set when the card is cut: the lights follow its outline. */
  outline?: Outline;
}

/** Lights all around a card. Goes after the card's box: frosted glass blurs whatever is behind it. */
export function RgbRing({ card, extra = 0, outline }: RingProps) {
  const { border, radius, opacity } = card;
  const width = border.width + extra;
  const colors = `conic-gradient(from 210deg, ${stopsCss(loopStops(border.stops))})`;
  if (outline)
    return (
      <div
        class="pointer-events-none absolute inset-0"
        style={{
          opacity: opacity / 100,
          background: colors,
          mask: lineMask(outline.path, outline, width),
          // Keeps the inner half of the line.
          clipPath: `path("${outline.path}")`,
        }}
      />
    );
  return (
    <div
      class="pointer-events-none absolute inset-0 border-solid border-transparent [mask:linear-gradient(var(--color-shade)_0_0)_padding-box_exclude,linear-gradient(var(--color-shade)_0_0)_border-box]"
      style={{
        opacity: opacity / 100,
        borderWidth: `${width}px`,
        borderRadius: radius.map((r) => `${r}px`).join(" "),
        background: `${colors} border-box`,
      }}
    />
  );
}

interface GlowProps {
  card: Bordered;
  /** See RgbRing. */
  outline?: Outline;
}

/** Light cast around a card by its RGB border. Goes before the card's box, so it stays behind. */
export function RgbGlow({ card, outline }: GlowProps) {
  const { border, opacity } = card;
  // Blurred here: a mask on the same element would cut the blur off.
  return (
    <div
      class="pointer-events-none absolute inset-0 blur-[10px]"
      style={{ opacity: border.glow / 100 }}
    >
      {border.look === "rgb" ? (
        <RgbRing card={card} extra={GLOW} outline={outline} />
      ) : (
        <div style={{ opacity: opacity / 100 }}>
          <RgbBar border={border} extra={GLOW} outline={outline} />
        </div>
      )}
    </div>
  );
}
