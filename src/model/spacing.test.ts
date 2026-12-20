import { expect, it } from "vitest";

import { DEFAULT_DATA } from "./constants";
import { hasGap, hasTrim } from "./spacing";
import { createCard } from "./templates";
import type { Card, CardType } from "./types";

const make = (type: CardType, data = {}) => {
  const card = createCard(type, { x: 0, y: 0, w: 240, h: 156 });
  return { ...card, data: { ...card.data, ...data } } as Card;
};

it("hasGap: only for widgets that show several things apart", () => {
  const types = Object.keys(DEFAULT_DATA) as CardType[];
  expect(types.filter((type) => hasGap(make(type)))).toEqual([
    "clock",
    "countdown",
    "weather",
    "system",
    "search",
  ]);
  // Only the time is left.
  expect(hasGap(make("clock", { showDate: false }))).toBe(false);
  expect(hasGap(make("weather", { look: "scene" }))).toBe(false);
});

it("hasTrim: whatever the look", () => {
  expect(hasTrim(make("weather", { look: "scene" }))).toBe(true);
  expect(hasTrim(make("greeting"))).toBe(true);
  expect(hasTrim(make("note"))).toBe(false);
});
