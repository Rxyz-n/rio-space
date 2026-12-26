import { expect, it } from "vitest";

import { DEFAULT_BORDER } from "./constants";
import { canMerge, insideGroup, settleGroups } from "./group";
import { lockTo, settle, withLock } from "./lock";
import { createCard } from "./templates";
import type { Card } from "./types";

const plain = createCard("group", { x: 100, y: 50, w: 400, h: 200 });
const group: Card = {
  ...plain,
  label: { on: true, look: "tab", title: "RIO", tag: "" },
  style: { ...plain.style, borders: [{ ...DEFAULT_BORDER, width: 4 }] },
};
const inGroup = (type: Parameters<typeof createCard>[0], id = group.id) => ({
  ...createCard(type, { x: 10, y: 20, w: 80, h: 60 }),
  group: id,
});

it("shows its cards inside its border, below its label", () => {
  expect(insideGroup(group)).toEqual({ x: 104, y: 86, w: 392, h: 160 });
});

it("takes out what can't be in a Group, where it is on screen", () => {
  const cards = [
    inGroup("clock"),
    inGroup("sticker"),
    inGroup("pet"),
    inGroup("group"),
    inGroup("note", "gone"),
    group,
  ];
  expect(settleGroups(cards).map((c) => [c.group, c.x, c.y])).toEqual([
    [group.id, 10, 20],
    [null, 114, 106],
    [null, 114, 106],
    [null, 114, 106],
    [null, 10, 20],
    [null, 100, 50],
  ]);
  // Nothing to change: the same list.
  const fine = [cards[0], group];
  expect(settleGroups(fine)).toBe(fine);
});

it("lets go of its cards when it is no longer a Group", () => {
  const other = { ...group, type: "empty" } as Card;
  expect(settleGroups([inGroup("clock"), other])[0]).toMatchObject({
    group: null,
    x: 114,
    y: 106,
  });
});

it("keeps a sticker stuck to a card in a Group", () => {
  const clock = inGroup("clock");
  const bow = createCard("sticker", { x: 5, y: 5, w: 80, h: 60 });
  const stuck = withLock(bow, lockTo(bow, clock));
  expect(settle([clock, group, stuck])[2]).toMatchObject({
    // 5px to the left of the clock, 15px above it.
    x: 109,
    y: 91,
    data: { lock: { card: clock.id } },
  });
});

it("puts together cards of the page, with at most one Group among them", () => {
  const box = { x: 0, y: 0, w: 80, h: 60 };
  const [clock, note, sticker] = (["clock", "note", "sticker"] as const).map(
    (type) => createCard(type, box),
  );
  expect(canMerge([clock, note])).toBe(true);
  expect(canMerge([clock, group])).toBe(true);
  expect(canMerge([clock])).toBe(false);
  expect(canMerge([sticker, group])).toBe(false);
  expect(canMerge([clock, group, { ...group, id: "other" }])).toBe(false);
  expect(canMerge([inGroup("clock"), inGroup("note")])).toBe(false);
});
