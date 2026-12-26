import { clamp, newId } from "@/utils";
import { insideGroup, onPage, settleGroups, takeOut } from "./group";
import type { Card, Lock, Point, Rect } from "./types";

/** Where a sticker is stuck, if it is. */
export const lockOf = (c: Card): Lock | null =>
  c.type === "sticker" ? c.data.lock : null;

/** The cards that place themselves on the page, or in a Group: all there but the stickers stuck to a card. */
export const freeCards = (cards: Card[], group: string | null = null) =>
  cards.filter((c) => c.group === group && !lockOf(c));

/** The same card, stuck elsewhere or unstuck. Only a sticker can be stuck. */
export const withLock = (c: Card, lock: Lock | null): Card =>
  c.type === "sticker" ? { ...c, data: { ...c.data, lock } } : c;

/** Copies of these cards with new ids, which `ids` gives by the old ones. Those in a Group or stuck to a card that is copied too are now in its copy, or stuck to it. */
export function renewIds(cards: Card[]) {
  const ids = new Map(cards.map((c) => [c.id, newId()]));
  const copies = cards.map((c) => {
    const lock = lockOf(c);
    const group = c.group && (ids.get(c.group) ?? c.group);
    const copy = { ...c, id: ids.get(c.id)!, group };
    return lock
      ? withLock(copy, { ...lock, card: ids.get(lock.card) ?? lock.card })
      : copy;
  });
  return { ids, copies };
}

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

/** The stickers stuck to these cards, in layer order: those under their card, and those above it. */
export function stuckTo(cards: Card[], ids: string[]) {
  const under: Card[] = [];
  const above: Card[] = [];
  cards.forEach((c, i) => {
    const lock = lockOf(c);
    if (!lock || !ids.includes(lock.card)) return;
    const at = cards.findIndex((o) => o.id === lock.card);
    (i < at ? under : above).push(c);
  });
  return { under, above };
}

/** Puts cards of the page or of a Group elsewhere, where they are on screen, then moves them by `by`: into the Group `group`, over the cards it has, or on the page when null, just above the Group they were in. The stickers stuck to them stay on the page, next to the Group: those above their card just above it, those under just under. */
export function changePlace(
  cards: Card[],
  ids: string[],
  group: string | null,
  [dx, dy]: Point = [0, 0],
): Card[] {
  const out = cards.filter((c) => c.group && ids.includes(c.id));
  const all = (out.length ? takeOut(cards, out) : cards).map((c) =>
    ids.includes(c.id) ? { ...c, x: c.x + dx, y: c.y + dy } : c,
  );
  const into = all.find((c) => c.id === group);
  if (!into) return all;
  const corner = insideGroup(into);
  const { under, above } = stuckTo(all, ids);
  const added = all.filter((c) => ids.includes(c.id));
  const moved = [...added, ...under, ...above];
  return [
    ...all.flatMap((c) =>
      moved.includes(c) ? [] : c === into ? [...under, c, ...above] : [c],
    ),
    ...added.map((c) => ({
      ...c,
      group,
      x: c.x - corner.x,
      y: c.y - corner.y,
    })),
  ];
}

/** Puts each stuck sticker on its card, also one in a Group. One whose card is gone or has become a sticker comes unstuck where it is. Cards that can't be in their Group leave it, see `settleGroups`. Returns `cards` itself when nothing changes. */
export function settle(all: Card[]): Card[] {
  const cards = settleGroups(all);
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
    const group = card.group ? byId.get(card.group) : undefined;
    const { x, y } = lockedRect(c, lock, onPage(card, group));
    if (x === c.x && y === c.y) return c;
    changed = true;
    return { ...c, x, y };
  });
  return changed ? next : cards;
}
