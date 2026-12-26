import type { Guide } from "@/layout/snap";
import { px } from "@/utils/style";

interface Props {
  guides: Guide[];
}

/** Thin lines along what the dragged card is aligned with. The bands over gaps and padding go under the cards: see Bands. */
export const Guides = ({ guides }: Props) => (
  <>
    {guides.map(
      ({ kind, rect }, i) =>
        kind === "line" && (
          <div
            key={i}
            data-guide={kind}
            class="pointer-events-none absolute z-2001 bg-guide"
            style={px(rect)}
          />
        ),
    )}
  </>
);
