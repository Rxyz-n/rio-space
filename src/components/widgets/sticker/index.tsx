import { useId } from "preact/hooks";

import { useSticker } from "@/hooks/use-sticker";
import type { CardOf, CastShadow } from "@/model/types";

/** How steep a straight edge blurred by half a distance is at that distance away, times the distance: its alpha changes by this much over a pixel. */
const FADE = 0.108;
/** How much is left of a straight edge, blurred by half a distance, at that distance away. */
const EDGE = 0.02275;

interface Props {
  card: CardOf<"sticker">;
  /** Size of the card on screen, px. */
  w: number;
  h: number;
}

/** A sticker, as if cut out of paper: its solid borders go around its shape, one outside the other, and its drop shadows are cast by both, always downwards however it is turned. Drawn by CardSlot over the whole card, without the card's box. */
export function Sticker({ card, w, h }: Props) {
  const id = useId();
  const { rotate } = card.data;
  const { url } = useSticker(card.data);
  const { opacity } = card.style;
  const borders = card.style.borders.filter(
    (b) => b.visible && b.look === "solid" && b.width > 0,
  );
  const shadows = card.style.shadows.filter(
    (s): s is CastShadow => s.visible && s.type === "drop",
  );
  // How far out each border reaches: the last one is on top, so it goes closest to the sticker.
  const reach = borders.map((_, i) =>
    borders.slice(i).reduce((sum, b) => sum + b.width, 0),
  );
  const room =
    (reach[0] ?? 0) +
    Math.max(
      0,
      ...shadows.map((s) => s.blur * 1.5 + Math.abs(s.x) + Math.abs(s.y)),
    ) +
    // Corners turned out of the box.
    Math.hypot(w, h) / 2;
  const look = borders.length > 0 || shadows.length > 0;
  return (
    <svg
      class="pointer-events-none absolute inset-0 overflow-visible"
      width={w}
      height={h}
      style={{ opacity: opacity / 100 }}
      aria-hidden="true"
    >
      {look && (
        <filter
          id={id}
          filterUnits="userSpaceOnUse"
          x={-room}
          y={-room}
          width={w + 2 * room}
          height={h + 2 * room}
          color-interpolation-filters="sRGB"
        >
          {borders.map((b, i) => {
            // The shape blurred, then cut where it has faded to what is left of an edge that far away: round at its corners, filling narrow gaps.
            // Over about a pixel; steeper for a thin border, or what isn't blurred at all would keep some color.
            const slope = Math.max(reach[i] / FADE, 0.5 / EDGE);
            return [
              <feGaussianBlur
                key={`blur${i}`}
                in="SourceAlpha"
                stdDeviation={reach[i] / 2}
              />,
              <feComponentTransfer key={`cut${i}`} result={`cut${i}`}>
                <feFuncA
                  type="linear"
                  slope={slope}
                  intercept={0.5 - slope * EDGE}
                />
              </feComponentTransfer>,
              <feFlood key={`color${i}`} flood-color={b.color} />,
              <feComposite
                key={`border${i}`}
                in2={`cut${i}`}
                operator="in"
                result={`border${i}`}
              />,
            ];
          })}
          <feMerge result="shape">
            {borders.map((_, i) => (
              <feMergeNode key={i} in={`border${i}`} />
            ))}
            <feMergeNode in="SourceGraphic" />
          </feMerge>
          {shadows.map((s, i) => [
            <feGaussianBlur
              key={`blur${i}`}
              in="shape"
              stdDeviation={s.blur / 2}
            />,
            <feOffset
              key={`offset${i}`}
              dx={s.x}
              dy={s.y}
              result={`cast${i}`}
            />,
            <feFlood
              key={`color${i}`}
              flood-color={s.color}
              flood-opacity={s.opacity / 100}
            />,
            <feComposite
              key={`shadow${i}`}
              in2={`cast${i}`}
              operator="in"
              result={`shadow${i}`}
            />,
          ])}
          <feMerge>
            {shadows.map((_, i) => (
              <feMergeNode key={i} in={`shadow${i}`} />
            ))}
            <feMergeNode in="shape" />
          </feMerge>
        </filter>
      )}
      {/* Turned inside the filter, so the shadows are cast in the card's upright space. */}
      <g filter={look ? `url(#${id})` : undefined}>
        {url && (
          <image
            href={url}
            width={w}
            height={h}
            transform={`rotate(${rotate} ${w / 2} ${h / 2})`}
          />
        )}
      </g>
    </svg>
  );
}
