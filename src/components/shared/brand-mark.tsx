import type { Brand } from "@/model/brands";
import type { LogoColor } from "@/model/types";
import { clsx } from "@/utils";

interface Props {
  brand: Brand;
  color: LogoColor;
}

/** A brand's logo, 1em wide and tall. `--mark`: size of the drawing when it has no tile. */
export const BrandMark = ({ brand, color }: Props) => (
  <span
    class={clsx(
      "grid size-[1em] place-items-center",
      color === "tiles"
        ? // The thin line keeps a tile apart from a card of the same color.
          "rounded-[24%] inset-ring inset-ring-current/(--soft)"
        : "card-accent",
    )}
    style={
      color === "tiles"
        ? { background: brand.color, color: brand.ink }
        : undefined
    }
  >
    <svg
      class={clsx(
        // Or the edges are cut off where the drawing starts between two pixels.
        "overflow-visible",
        color === "tiles" ? "size-[0.58em]" : "size-[var(--mark,0.8em)]",
      )}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      {brand.paths.map(({ d, fill }) => (
        <path
          key={d}
          d={d}
          fill={color === "tiles" && fill ? fill : undefined}
          // Closes the gaps between parts that now have the same color.
          stroke={color === "mono" && fill ? "currentColor" : undefined}
          stroke-width="0.06"
        />
      ))}
    </svg>
  </span>
);
