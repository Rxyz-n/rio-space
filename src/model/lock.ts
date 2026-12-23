import { clamp } from "@/utils";
import type { Card, Lock, Rect } from "./types";

/** Where a sticker is stuck, if it is. */
export const lockOf = (c: Card): Lock | null =>
  c.type === "sticker" ? c.data.lock : null;

/** The cards that place themselves: all but the stickers stuck to a card. */
export const freeCards = (cards: Card[]) => cards.filter((c) => !lockOf(c));

/** The same card, stuck elsewhere or unstuck. Only a sticker can be stuck. */
export const withLock = (c: Card, lock: Lock | null): Card =>
  c.type === "sticker" ? { ...c, data: { ...c.data, lock } } : c;

/** Sticks a sticker, where it is, to a card: to the corner, middle of an edge or center of the card nearest to its own center. */
export function lockTo(sticker: Rect, card: Card): Lock {
  const cx = sticker.x + sticker.w / 2;
  const cy = sticker.y + sticker.h / 2;
  const near = (at: number, from: number, size: number) =>
    Math.round(clamp((at - from) / size, 0, 1) * 2) / 2;
  const ax = near(cx, card.x, card.w);
  const ay = near(cy, card.y, card.h);
  return {
    card: card.id,
    ax,
    ay,
    dx: cx - (card.x + ax * card.w),
    dy: cy - (card.y + ay * card.h),
  };
}

/** Where a stuck sticker goes when its card is at `card`. */
export const lockedRect = (sticker: Rect, lock: Lock, card: Rect): Rect => ({
  x: Math.round(card.x + lock.ax * card.w + lock.dx - sticker.w / 2),
  y: Math.round(card.y + lock.ay * card.h + lock.dy - sticker.h / 2),
  w: sticker.w,
  h: sticker.h,
});

/** Puts each stuck sticker on its card. One whose card is gone, or has become a sticker, comes unstuck where it is. Returns `cards` itself when nothing changes. */
export function settle(cards: Card[]): Card[] {
  const byId = new Map(cards.map((c) => [c.id, c]));
  let changed = false;
  const next = cards.map((c) => {
    const lock = lockOf(c);
    if (!lock) return c;
    const card = byId.get(lock.card);
    if (!card || card.type === "sticker") {
      changed = true;
      return withLock(c, null);
    }
    const { x, y } = lockedRect(c, lock, card);
    if (x === c.x && y === c.y) return c;
    changed = true;
    return { ...c, x, y };
  });
  return changed ? next : cards;
}
