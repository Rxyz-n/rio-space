import { loopStops } from "@/model/gradient";
import type { Bordered, BorderSide } from "@/model/types";
import { clsx } from "@/utils";
import { stopsCss } from "@/utils/style";
import { ImageBorder } from "./image-border";

/** Extra width of the blurred lights, or a thin border would barely glow. */
const GLOW = 14;

/** Where a border along one side is, the size its width sets, and the direction its lights run. */
const STRIP: Record<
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
  /** One side of the outline, from sidePath. */
  edge: (side: BorderSide) => string;
  w: number;
  h: number;
}

/** A line `width` × 2 px wide along `path`, as an image to mask with. Clipped to the outline, its inner half is left. */
const lineMask = (path: string, { w, h }: Outline, width: number) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path d="${path}" fill="none" stroke="#111215" stroke-width="${width * 2}"/></svg>`,
  )}")`;

interface Props {
  card: Bordered;
  /** Extra width. */
  extra?: number;
  /** Set when the card is cut: the border follows its outline. */
  outline?: Outline;
}

/** One border of a card, over its box. The card's rounded corners cut it, but not a picture of a frame. */
export function BorderLayer({ card, extra = 0, outline }: Props) {
  const { border, radius, opacity } = card;
  if (border.look === "image") return <ImageBorder card={card} />;
  const { side } = border;
  const width = border.width + extra;
  const paint =
    border.look === "solid"
      ? border.color
      : side === "all"
        ? `conic-gradient(from 210deg, ${stopsCss(loopStops(border.stops))})`
        : `linear-gradient(${STRIP[side].angle}deg, ${stopsCss(border.stops)})`;
  if (outline)
    return (
      <div
        class="pointer-events-none absolute inset-0"
        style={{
          opacity: opacity / 100,
          background: paint,
          mask: lineMask(
            side === "all" ? outline.path : outline.edge(side),
            outline,
            width,
          ),
          // Keeps the inner half of the line.
          clipPath: `path("${outline.path}")`,
        }}
      />
    );
  const corners = radius.map((r) => `${r}px`).join(" ");
  if (side === "all")
    return (
      <div
        class="pointer-events-none absolute inset-0 border-solid border-transparent [mask:linear-gradient(var(--color-shade)_0_0)_padding-box_exclude,linear-gradient(var(--color-shade)_0_0)_border-box]"
        style={{
          opacity: opacity / 100,
          borderWidth: `${width}px`,
          borderRadius: corners,
          background: `${paint} border-box`,
        }}
      />
    );
  const { place, size } = STRIP[side];
  return (
    <div
      class="pointer-events-none absolute inset-0 overflow-clip"
      style={{ opacity: opacity / 100, borderRadius: corners }}
    >
      <div
        class={clsx("absolute", place)}
        style={{ [size]: `${width}px`, background: paint }}
      />
    </div>
  );
}

/** Light cast around a card by an RGB border. Goes before the card's box, so it stays behind. */
export const BorderGlow = ({ card, outline }: Omit<Props, "extra">) => (
  // Blurred here: a mask on the same element would cut the blur off.
  <div
    class="pointer-events-none absolute inset-0 blur-[10px]"
    style={{ opacity: card.border.glow / 100 }}
  >
    <BorderLayer card={card} extra={GLOW} outline={outline} />
  </div>
);
