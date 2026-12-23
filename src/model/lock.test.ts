import { expect, it } from "vitest";

import { lockedRect, lockTo, settle, withLock } from "./lock";
import { createCard } from "./templates";

const weather = createCard("weather", { x: 100, y: 100, w: 300, h: 200 });

it("sticks to the nearest of nine points, where the sticker is", () => {
  // Center at 390, 90: past the top right corner.
  const bow = { x: 350, y: 60, w: 80, h: 60 };
  const lock = lockTo(bow, weather);
  expect(lock).toEqual({ card: weather.id, ax: 1, ay: 0, dx: -10, dy: -10 });
  expect(lockedRect(bow, lock, weather)).toEqual(bow);
  // Over the middle of the left edge.
  expect(lockTo({ x: 80, y: 180, w: 40, h: 40 }, weather)).toMatchObject({
    ax: 0,
    ay: 0.5,
  });
});

it("follows its point when the card is resized", () => {
  const bow = { x: 350, y: 60, w: 80, h: 60 };
  const lock = lockTo(bow, weather);
  // 100px wider: the top right corner moves 100px right.
  expect(lockedRect(bow, lock, { ...weather, w: 400 })).toEqual({
    ...bow,
    x: 450,
  });
});

it("puts stuck stickers on their cards, and unsticks those whose card is gone", () => {
  const bow = createCard("sticker", { x: 350, y: 60, w: 80, h: 60 });
  const stuck = withLock(bow, lockTo(bow, weather));
  const moved = { ...weather, x: 0 };
  expect(settle([moved, stuck])[1]).toMatchObject({ x: 250, y: 60 });
  const lone = settle([stuck])[0];
  expect(lone).toMatchObject({ x: 350, data: { lock: null } });
  // Nothing to change: the same list.
  const cards = [weather, stuck];
  expect(settle(cards)).toBe(cards);
});
