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

interface BarProps {
  border: Style["border"];
  /** Extra thickness. */
  extra?: number;
}

/** Lights along one side of a card. */
export function RgbBar({ border, extra = 0 }: BarProps) {
  const { place, size, angle } = BAR[border.side];
  return (
    <div
      class={clsx("pointer-events-none absolute", place)}
      style={{
        [size]: `${border.width + extra}px`,
        background: `linear-gradient(${angle}deg, ${stopsCss(border.stops)})`,
      }}
    />
  );
}

interface RingProps {
  card: Bordered;
  /** Extra width. */
  extra?: number;
}

/** Lights all around a card. Goes after the card's box: frosted glass blurs whatever is behind it. */
export function RgbRing({ card, extra = 0 }: RingProps) {
  const { border, radius, corner, opacity } = card;
  return (
    <div
      class="pointer-events-none absolute inset-0 border-solid border-transparent [mask:linear-gradient(var(--color-shade)_0_0)_padding-box_exclude,linear-gradient(var(--color-shade)_0_0)_border-box]"
      style={{
        opacity: opacity / 100,
        borderWidth: `${border.width + extra}px`,
        borderRadius: radius.map((r) => `${r}px`).join(" "),
        cornerShape: corner,
        background: `conic-gradient(from 210deg, ${stopsCss(loopStops(border.stops))}) border-box`,
      }}
    />
  );
}

interface GlowProps {
  card: Bordered;
}

/** Light cast around a card by its RGB border. Goes before the card's box, so it stays behind. */
export function RgbGlow({ card }: GlowProps) {
  const { border, opacity } = card;
  // Blurred here: a mask on the same element would cut the blur off.
  return (
    <div
      class="pointer-events-none absolute inset-0 blur-[10px]"
      style={{ opacity: border.glow / 100 }}
    >
      {border.look === "rgb" ? (
        <RgbRing card={card} extra={GLOW} />
      ) : (
        <div style={{ opacity: opacity / 100 }}>
          <RgbBar border={border} extra={GLOW} />
        </div>
      )}
    </div>
  );
}
