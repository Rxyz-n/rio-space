import type { Area } from "@/layout/follow";
import { follow } from "@/layout/follow";
import { rectOf, sameRect } from "@/layout/place";
import type { Contents } from "@/layout/snap";
import { isEqual } from "@/utils";
import { borderRoom, labelRoom } from "@/utils/style";
import type { Card, Doc, Four, Rect, Size } from "./types";

/** Whether a card can be in a Group: not one more Group, nor what goes over other cards. */
export const canGroup = ({ type }: Pick<Card, "type">) =>
  type !== "group" && type !== "sticker" && type !== "pet";

/** Whether the selected cards can be put together in a Group: a new one, or the only one among them. */
export const canMerge = (cards: Card[]) =>
  cards.length > 1 &&
  cards.some(canGroup) &&
  cards.every((c) => !c.group) &&
  cards.filter((c) => c.type === "group").length < 2;

/** The cards placed on the page itself: all but those in a Group. */
export const pageCards = (cards: Card[]) => cards.filter((c) => !c.group);

/** Room the borders and label of a Group take: top, right, bottom, left. In whole px, so the places of its cards are too. */
export function groupRoom(group: Card): Four {
  const [top, right, bottom, left] = borderRoom(group.style.borders);
  return [
    Math.round(top) + labelRoom(group),
    Math.round(right),
    Math.round(bottom),
    Math.round(left),
  ];
}

/** Where a Group shows its cards, on the page. Their x and y count from its top left corner. */
export function insideGroup(group: Card): Rect {
  const [top, right, bottom, left] = groupRoom(group);
  return {
    x: group.x + left,
    y: group.y + top,
    w: group.w - left - right,
    h: group.h - top - bottom,
  };
}

/** Where a card is on the page: `group` is the Group it is in, if any. */
export function onPage({ x, y, w, h }: Rect, group?: Card): Rect {
  const corner = group ? insideGroup(group) : { x: 0, y: 0 };
  return { x: x + corner.x, y: y + corner.y, w, h };
}

/** Where cards are placed: the page or a Group. */
export interface Place extends Area {
  /** Id of the Group, null for the page. */
  group: string | null;
  /** Its top left corner, from which its cards are placed, on the page. */
  x: number;
  y: number;
}

/** Gap between the cards in a Group until another is set, px. */
const GROUP_GAP = 12;

/** The gaps of a Group: never Auto, though its style can say so, as from a component. */
export const gapsOf = ({ style: { gapX, gapY } }: Card) => ({
  gapX: gapX ?? GROUP_GAP,
  gapY: gapY ?? GROUP_GAP,
});

/** The place a Group gives its cards. */
function placeInside(group: Card): Place {
  const { x, y, w, h } = insideGroup(group);
  return {
    group: group.id,
    x,
    y,
    W: w,
    H: h,
    padding: group.style.padding,
    ...gapsOf(group),
  };
}

/** `group`: id of a Group, or null for the page, whose size is `page`. */
export function placeOf(
  { cards, frame }: Doc,
  group: string | null,
  page: Size,
): Place {
  const card = cards.find((c) => c.id === group);
  if (card) return placeInside(card);
  const { padding, gapX, gapY } = frame;
  return { group: null, x: 0, y: 0, ...page, padding, gapX, gapY };
}

/** New places of the cards in a Group, by id, when it goes from `was` to `now`: see `follow`. `resized`: the Group itself has another size, which its cards don't take on. */
function followInside(
  cards: Card[],
  was: Place,
  now: Place,
  resized: boolean,
): Map<string, Rect> {
  const inside = cards.filter((c) => c.group === now.group);
  const places = follow(inside.map(rectOf), was, now, !resized);
  return new Map(inside.map((c, i) => [c.id, places[i]]));
}

/** After a change from `doc` to `next`: in each Group whose size, padding or gaps are new, the cards follow. Counts from `base`, the start of the run of changes, so going back to the first number puts every card back. A change that places cards of the Group itself, as taking more of them in, is left as it is. */
export function followGroups(next: Doc, doc: Doc, base: Doc): Doc {
  // Wherever the Group itself is: its cards go with it.
  const sameArea = (a: Place, b: Place) => isEqual({ ...a, x: b.x, y: b.y }, b);
  const isIn = (d: Doc, c: Card) =>
    d.cards.some((o) => o.id === c.id && o.group === c.group && sameRect(o, c));
  const moved = new Map<string, Rect>();
  for (const group of next.cards) {
    if (group.type !== "group") continue;
    const now = placeInside(group);
    const [last, start] = [doc, base].map((d) =>
      d.cards.find((c) => c.id === group.id),
    );
    if (last?.type !== "group" || start?.type !== "group") continue;
    const was = placeInside(start);
    if (sameArea(placeInside(last), now) && sameArea(was, now)) continue;
    const cards = next.cards.filter((c) => c.group === group.id);
    if (!cards.every((c) => isIn(doc, c) || isIn(base, c))) continue;
    const resized = group.w !== start.w || group.h !== start.h;
    for (const [id, to] of followInside(base.cards, was, now, resized))
      moved.set(id, to);
  }
  if (!moved.size) return next;
  return {
    ...next,
    cards: next.cards.map((c) => {
      const to = moved.get(c.id);
      return !to || sameRect(c, to) ? c : { ...c, ...to };
    }),
  };
}

/** What the edges of a Group can snap to in it while it is resized. Stuck stickers are never in a Group. */
export function contentsOf(doc: Doc, group: Card): Contents {
  const larger = { ...group, w: group.w + 1, h: group.h + 1 };
  const cards = doc.cards.map((c) => (c.id === group.id ? larger : c));
  const next = followGroups({ ...doc, cards }, doc, doc).cards;
  return {
    area: placeInside(group),
    room: groupRoom(group),
    cards: doc.cards.flatMap((c, i) =>
      c.group === group.id
        ? {
            rect: rectOf(c),
            follows: { x: next[i].x !== c.x, y: next[i].y !== c.y },
          }
        : [],
    ),
  };
}

/** A card taken out of its Group, to the page: it stays where it is on screen. */
const toPage = (c: Card, group: Card): Card => ({
  ...c,
  group: null,
  ...onPage(c, group),
});

/** Takes these out of their Groups, each to just above its Group. */
export const takeOut = (cards: Card[], out: Card[]): Card[] =>
  cards.flatMap((c) =>
    out.includes(c)
      ? []
      : [c, ...out.filter((o) => o.group === c.id).map((o) => toPage(o, c))],
  );

/** Takes out the cards that can't be in a Group, or are in something else. Returns `cards` itself when nothing changes. */
export function settleGroups(cards: Card[]): Card[] {
  const byId = new Map(cards.map((c) => [c.id, c]));
  let changed = false;
  const next = cards.map((c) => {
    if (!c.group) return c;
    const group = byId.get(c.group);
    if (group?.type === "group" && canGroup(c)) return c;
    changed = true;
    return group ? toPage(c, group) : { ...c, group: null };
  });
  return changed ? next : cards;
}
