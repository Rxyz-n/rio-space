import { useId } from "preact/hooks";

import type { Bevel, CastShadow } from "@/model/types";
import { bevelPieces } from "@/utils/bevel";

interface Props<T> {
  shadow: T;
  /** The card's outline, from cutPath. */
  path: string;
  w: number;
  h: number;
}

/** Room around the card for a shadow's blur and offset. */
const room = ({ x, y, blur }: CastShadow) =>
  blur * 1.5 + Math.abs(x) + Math.abs(y);

/** The shadow of a cut card, along its outline. Like a box-shadow, only outside it: a see-through card doesn't show it underneath. Goes before the card's box. `opacity`: the card's. */
export function DropShadow({
  shadow,
  path,
  w,
  h,
  opacity,
}: Props<CastShadow> & { opacity: number }) {
  const id = useId();
  const r = room(shadow);
  return (
    <svg
      class="pointer-events-none absolute inset-0 overflow-visible"
      width={w}
      height={h}
      style={{ opacity: opacity / 100 }}
      aria-hidden="true"
    >
      <filter
        id={id}
        filterUnits="userSpaceOnUse"
        x={-r}
        y={-r}
        width={w + 2 * r}
        height={h + 2 * r}
      >
        {/* Half the blur, as a box-shadow does. */}
        <feGaussianBlur in="SourceAlpha" stdDeviation={shadow.blur / 2} />
        <feOffset dx={shadow.x} dy={shadow.y} result="cast" />
        <feFlood
          flood-color={shadow.color}
          flood-opacity={shadow.opacity / 100}
        />
        <feComposite in2="cast" operator="in" />
        <feComposite in2="SourceAlpha" operator="out" />
      </filter>
      <path d={path} filter={`url(#${id})`} />
    </svg>
  );
}

/** A shadow cast in from the card's edges, as if the card were pressed in. Goes inside the card's box, over its fills. */
export function InnerShadow({ shadow, path, w, h }: Props<CastShadow>) {
  const id = useId();
  // Outside the card, which casts the shadow, has to reach this far for the blur to take it in.
  const r = room(shadow);
  return (
    <svg
      class="pointer-events-none absolute inset-0"
      width={w}
      height={h}
      aria-hidden="true"
    >
      <filter
        id={id}
        filterUnits="userSpaceOnUse"
        x={-r}
        y={-r}
        width={w + 2 * r}
        height={h + 2 * r}
      >
        {/* Everything but the card. */}
        <feComponentTransfer in="SourceAlpha">
          <feFuncA type="table" tableValues="1 0" />
        </feComponentTransfer>
        <feGaussianBlur stdDeviation={shadow.blur / 2} />
        <feOffset dx={shadow.x} dy={shadow.y} result="cast" />
        <feFlood
          flood-color={shadow.color}
          flood-opacity={shadow.opacity / 100}
        />
        <feComposite in2="cast" operator="in" />
        <feComposite in2="SourceAlpha" operator="in" />
      </filter>
      <path d={path} filter={`url(#${id})`} />
    </svg>
  );
}

/** How much the rim is blurred, so it fades into the card. */
const SOFT = 2;

/** A raised rim along the inside of the card's edges. Goes inside the card's box, over its fills: the box cuts it to the outline. */
export function BevelRim({ shadow, path, w, h }: Props<Bevel>) {
  const id = useId();
  const color = {
    1: shadow.light,
    0: `color-mix(in srgb, ${shadow.light}, ${shadow.dark})`,
    [-1]: shadow.dark,
  };
  return (
    <svg
      class="pointer-events-none absolute inset-0"
      width={w}
      height={h}
      aria-hidden="true"
    >
      <filter
        id={id}
        filterUnits="userSpaceOnUse"
        x={0}
        y={0}
        width={w}
        height={h}
      >
        <feGaussianBlur stdDeviation={SOFT} />
      </filter>
      {/* Smooth edges would let the card through between two pieces. The blur hides the steps. */}
      <g filter={`url(#${id})`} shape-rendering="crispEdges">
        {bevelPieces(path, shadow.size, 2 * SOFT).map((p) => (
          <polygon
            key={p.points.join()}
            points={p.points.map((q) => q.join(",")).join(" ")}
            style={{ fill: color[p.facing] }}
          />
        ))}
      </g>
    </svg>
  );
}
