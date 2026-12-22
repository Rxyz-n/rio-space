import { clsx } from "@/utils";
import { splitAlpha } from "@/utils/color";

/** Shows under a see-through color. */
const CHECKS =
  "repeating-conic-gradient(#8a8d96 0 25%, #d4d6dc 0 50%) 0 0 / 8px 8px";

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
      class={clsx(
        "block flex-none rounded shadow-[inset_0_0_0_1px_rgb(236_238_242/0.25)]",
        size,
      )}
      // The shadow is drawn over the background, so the edge shows on any color.
      style={{ background: `${layer}, ${CHECKS}` }}
    />
  );
}
