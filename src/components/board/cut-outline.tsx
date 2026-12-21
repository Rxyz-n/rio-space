import { useId } from "preact/hooks";

import type { Style } from "@/model/types";

interface Props {
  card: Style;
  /** The card's outline, from cutPath. */
  path: string;
  w: number;
  h: number;
}

/** The shadow of a cut card, along its outline. Like a box-shadow, only outside it: a see-through card doesn't show it underneath. Goes before the card's box. */
export function CutShadow({ card, path, w, h }: Props) {
  const id = useId();
  const { x, y, blur, color, opacity } = card.shadow;
  const room = blur * 1.5 + Math.abs(x) + Math.abs(y);
  return (
    <svg
      class="pointer-events-none absolute inset-0 overflow-visible"
      width={w}
      height={h}
      style={{ opacity: card.opacity / 100 }}
      aria-hidden="true"
    >
      <filter
        id={id}
        filterUnits="userSpaceOnUse"
        x={-room}
        y={-room}
        width={w + 2 * room}
        height={h + 2 * room}
      >
        {/* Half the blur, as a box-shadow does. */}
        <feGaussianBlur in="SourceAlpha" stdDeviation={blur / 2} />
        <feOffset dx={x} dy={y} result="cast" />
        <feFlood flood-color={color} flood-opacity={opacity / 100} />
        <feComposite in2="cast" operator="in" />
        <feComposite in2="SourceAlpha" operator="out" />
      </filter>
      <path d={path} filter={`url(#${id})`} />
    </svg>
  );
}

/** The solid border of a cut card, along its outline. Goes after the card's box. */
export function CutBorder({ card, path, w, h }: Props) {
  const { width, color } = card.border;
  return (
    <svg
      class="pointer-events-none absolute inset-0 overflow-visible"
      width={w}
      height={h}
      // Keeps the inner half of the stroke.
      style={{ opacity: card.opacity / 100, clipPath: `path("${path}")` }}
      aria-hidden="true"
    >
      <path d={path} fill="none" stroke={color} stroke-width={width * 2} />
    </svg>
  );
}
