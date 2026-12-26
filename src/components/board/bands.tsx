import type { Rect } from "@/model/types";
import { px } from "@/utils/style";

/** Bands over gaps and padding. See-through as a whole: those on one line, or that cross, aren't colored twice. */
export const Bands = ({ rects }: { rects: Rect[] }) =>
  rects.length > 0 && (
    <div class="pointer-events-none absolute inset-0 z-0 opacity-45">
      {rects.map((r, i) => (
        <div key={i} data-guide="gap" class="absolute bg-guide" style={px(r)} />
      ))}
    </div>
  );
