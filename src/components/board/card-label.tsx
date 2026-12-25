import type { Card, Four, Rect } from "@/model/types";
import { clamp } from "@/utils";
import { innerFrame, topPieces } from "@/utils/cut";

/** From the card's sides to the line of the "frame" look, px. */
const FRAME_INSET = 8;

interface Props {
  card: Card;
  /** Size of the card as shown, px. */
  rect: Rect;
  /** What the borders take on each side, px. */
  room: Four;
  /** See labelRoom. */
  height: number;
}

/** A card's label, along its top inside the borders: the title, what its look draws, then the tag. The card cuts it to its outline, so it follows a cut or rounded corner. What doesn't fit wraps to a second line, which is out of sight. */
export function CardLabel({ card, rect, room, height }: Props) {
  const { look, title, tag } = card.label;
  const { cuts, radius, padding } = card.style;
  const { w, h } = rect;
  const inset = room.map((n, i) => n + (i ? FRAME_INSET : height / 2)) as Four;
  const frame =
    look === "frame" ? innerFrame(cuts, radius, w, h, inset) : undefined;
  const pieces = topPieces(cuts, radius, w, h);
  // In line with the content, and away from where a corner cuts into the letters. Of a frame, the label draws the top side, between the corners.
  const start = frame
    ? frame.top[0] - room[3]
    : Math.max(clamp(padding[3], 12, 24), (pieces[0]?.[0] ?? 0) - 8 - room[3]);
  const end = frame
    ? w - frame.top[1] - room[1]
    : Math.max(
        clamp(padding[1], 12, 24),
        w - (pieces.at(-1)?.[1] ?? w) - 8 - room[1],
      );
  const name = title && <b class="title">{title}</b>;
  const note = tag && <span class="tag">{tag}</span>;
  return (
    <>
      {frame && (
        <svg
          aria-hidden="true"
          class="pointer-events-none absolute size-px overflow-visible fill-none stroke-(--card-accent)/(--edge) stroke-[1.5px]"
          style={{ left: `${inset[3]}px`, top: `${inset[0]}px` }}
        >
          <path d={frame.path} />
        </svg>
      )}
      <div
        class="card-label"
        data-look={look}
        style={{
          inset: `${room[0]}px ${room[1]}px auto ${room[3]}px`,
          "--h": `${height}px`,
          "--start": `${start}px`,
          "--end": `${end}px`,
        }}
      >
        {look === "center" ? (
          <>
            <i />
            <span class="middle">
              {name}
              {note}
            </span>
            <i />
          </>
        ) : look === "window" || look === "crest" ? (
          <>
            {look === "window" && <i />}
            {name}
            <span class="side">{note}</span>
          </>
        ) : (
          <>
            {(look === "slash" || (look === "frame" && title)) && <i />}
            {name}
            <span class="fill">{look === "circuit" && <Traces />}</span>
            {note}
            {look === "frame" && tag && <i />}
          </>
        )}
      </div>
    </>
  );
}

/** The line of the "circuit" look, up to where it splits in two. It comes from far to the left, for any width. */
const Traces = () => (
  <svg viewBox="0 0 60 32" aria-hidden="true">
    <path d="M-4000 16H10L18 8H50M10 16H20L27 23H34" />
    <circle cx="53" cy="8" r="3" />
    <circle cx="37" cy="23" r="3" />
  </svg>
);
