import type { Guide } from "@/layout/snap";
import { clsx } from "@/utils";
import { px } from "@/utils/style";

interface Props {
  guides: Guide[];
}

/** What the dragged card is aligned with: thin lines, and a band over the gap to a card next to it or the padding to the edge of the frame. */
export const Guides = ({ guides }: Props) => (
  <>
    {guides.map(({ kind, rect }, i) => (
      <div
        key={i}
        data-guide={kind}
        class={clsx(
          "pointer-events-none absolute z-2001",
          kind === "gap" ? "bg-guide/45" : "bg-guide",
        )}
        style={px(rect)}
      />
    ))}
  </>
);
