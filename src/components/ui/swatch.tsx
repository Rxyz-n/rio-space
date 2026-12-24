import { clsx } from "@/utils";
import { splitAlpha } from "@/utils/color";

/** Checks shown under anything see-through. Add their place and size. */
export const CHECKS =
  "repeating-conic-gradient(var(--color-dim) 0 25%, var(--color-ink) 0 50%)";

interface Props {
  /** "#rrggbb" or "#rrggbbaa". */
  color: string;
  /** Shows the left half solid, so a faint color stays readable. */
  split?: boolean;
  /** Size classes. */
  class: string;
}

/** A color over a checkerboard. */
export function Swatch({ color, split, class: size }: Props) {
  const { hex, alpha } = splitAlpha(color);
  const layer =
    split && alpha < 100
      ? `linear-gradient(90deg, ${hex} 50%, ${color} 50%)`
      : `linear-gradient(${color} 0 0)`;
  return (
    <span
      class={clsx("block flex-none rounded inset-ring inset-ring-ink/25", size)}
      // The shadow is drawn over the background, so the edge shows on any color.
      style={{ background: `${layer}, ${CHECKS} 0 0 / 8px 8px` }}
    />
  );
}
