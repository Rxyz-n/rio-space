import type { Frame, Rect, Size } from "@/model/types";

/*
  Cards used to be placed on a hidden grid of 48 × 24 cells stretched over the window.
  Only used to turn the cells of layouts saved back then into px.
*/
export const COLS = 48;
export const ROWS = 24;
/** Smallest side of a card, in cells. */
export const MIN_CELLS = 2;
/** Largest gap, in cells: the smallest card keeps half a cell. */
const MAX_GAP = MIN_CELLS - 0.5;

/** Px places of cards given in cells, filling everything inside the frame's padding. */
export function cellsToPx(frame: Frame, { W, H }: Size): (r: Rect) => Rect {
  const [top, right, bottom, left] = frame.padding;
  const innerW = Math.max(COLS, W - left - right);
  const innerH = Math.max(ROWS, H - top - bottom);
  // Gap included. The second term applies when the gap hits its limit.
  const stepX = Math.min(
    (innerW + frame.gapX) / COLS,
    innerW / (COLS - MAX_GAP),
  );
  const stepY = Math.min(
    (innerH + frame.gapY) / ROWS,
    innerH / (ROWS - MAX_GAP),
  );
  const gapX = Math.min(frame.gapX, MAX_GAP * stepX);
  const gapY = Math.min(frame.gapY, MAX_GAP * stepY);
  // Rounds edges rather than widths, so cards sharing an edge always line up exactly.
  return (r) => {
    const x = Math.round(left + r.x * stepX);
    const y = Math.round(top + r.y * stepY);
    return {
      x,
      y,
      w: Math.round(left + (r.x + r.w) * stepX - gapX) - x,
      h: Math.round(top + (r.y + r.h) * stepY - gapY) - y,
    };
  };
}
