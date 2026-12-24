import type { Card, Four, Rect } from "@/model/types";
import { clamp } from "@/utils";
import { topPieces } from "@/utils/cut";

interface Props {
  card: Card;
  /** Size of the card as shown, px. */
  rect: Rect;
  /** What the borders take on each side, px. */
  room: Four;
  /** See labelRoom. */
  height: number;
}

/** A card's label, along its top inside the borders: the title on a tab, stripes, then the tag. The card cuts it to its outline, so the tab follows a cut or rounded corner. What doesn't fit wraps to a second line, which is out of sight. */
export function CardLabel({ card, rect, room, height }: Props) {
  const { title, tag } = card.label;
  const { cuts, radius, padding } = card.style;
  const pieces = topPieces(cuts, radius, rect.w, rect.h);
  // In line with the content, and away from where a corner cuts into the letters.
  const start = Math.max(
    clamp(padding[3], 12, 24),
    (pieces[0]?.[0] ?? 0) - 8 - room[3],
  );
  const end = Math.max(
    clamp(padding[1], 12, 24),
    rect.w - (pieces.at(-1)?.[1] ?? rect.w) - 8 - room[1],
  );
  return (
    <div
      class="absolute flex flex-wrap content-start gap-x-[0.5em] overflow-clip text-[length:calc(15px*var(--ts))] font-bold tracking-[0.06em] whitespace-nowrap select-none"
      style={{
        inset: `${room[0]}px ${room[1]}px auto ${room[3]}px`,
        height: `${height}px`,
        lineHeight: `${height}px`,
      }}
    >
      {title && (
        <span
          class="max-w-full overflow-clip bg-(--card-accent) pr-[1.4em] text-ellipsis text-(--page-text) [clip-path:polygon(0_0,100%_0,calc(100%-0.9em)_100%,0_100%)]"
          style={{ paddingLeft: `${start}px` }}
        >
          {title}
        </span>
      )}
      <span
        class="h-full min-w-0 flex-1 bg-[repeating-linear-gradient(135deg,color-mix(in_srgb,var(--card-accent)_var(--edge),transparent)_0_3px,transparent_3px_7px)] bg-clip-content py-[0.75em]"
        style={{
          marginLeft: title ? 0 : `${start}px`,
          marginRight: tag ? 0 : `${end}px`,
        }}
      />
      {tag && (
        <span
          class="text-[0.8em] text-(--secondary)"
          style={{ paddingRight: `${end}px` }}
        >
          {tag}
        </span>
      )}
    </div>
  );
}
