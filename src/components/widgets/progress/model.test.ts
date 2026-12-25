import { describe, expect, it } from "vitest";

import type { ProgressItem } from "@/model/types";
import {
  currentItem,
  isFinished,
  itemText,
  MAX_COUNT,
  oneMore,
  parseItem,
  unfinishedFirst,
} from "./model";

const item = (patch: Partial<ProgressItem>): ProgressItem => ({
  id: "a",
  title: "Title",
  done: 0,
  total: 0,
  ...patch,
});

describe("parseItem", () => {
  it.each([
    ["Frieren 8/28", "Frieren", 8, 28],
    ["  Hollow   Knight  7 / 10 ", "Hollow Knight", 7, 10],
    ["One Piece 1135/?", "One Piece", 1135, 0],
    ["One Piece 1135/0", "One Piece", 1135, 0],
    ["Persona 5", "Persona 5", 0, 0],
    ["Persona 5 3/12", "Persona 5", 3, 12],
    ["Fate/Zero", "Fate/Zero", 0, 0],
    ["Fate/Zero 2/25", "Fate/Zero", 2, 25],
    ["7/10 Hollow Knight", "7/10 Hollow Knight", 0, 0],
    ["Dandadan 14/12", "Dandadan", 12, 12],
    ["8/12", "", 8, 12],
    ["  ", "", 0, 0],
  ])("%j", (text, title, done, total) => {
    expect(parseItem(text)).toEqual({ title, done, total });
  });
});

it("itemText: reads back as the same item", () => {
  for (const patch of [
    { title: "Frieren", done: 8, total: 28 },
    { title: "One Piece", done: 1135, total: 0 },
    { title: "Persona 5", done: 0, total: 0 },
  ])
    expect(parseItem(itemText(item(patch)))).toEqual(patch);
});

it("isFinished: never without a total", () => {
  expect(isFinished({ done: 12, total: 12 })).toBe(true);
  expect(isFinished({ done: 11, total: 12 })).toBe(false);
  expect(isFinished({ done: 1135, total: 0 })).toBe(false);
});

it("oneMore: stops at the total", () => {
  expect(oneMore(item({ done: 11, total: 12 }))).toBe(12);
  expect(oneMore(item({ done: 12, total: 12 }))).toBe(12);
  expect(oneMore(item({ done: 1135 }))).toBe(1136);
  expect(oneMore(item({ done: MAX_COUNT }))).toBe(MAX_COUNT);
});

describe("order", () => {
  const items = [
    item({ id: "done", done: 26, total: 26 }),
    item({ id: "b", done: 8, total: 28 }),
    item({ id: "c", done: 1135 }),
  ];
  const progress = { look: "next", items } as const;

  it("unfinishedFirst: finished items last, without changing the list", () => {
    expect(unfinishedFirst(items).map((i) => i.id)).toEqual(["b", "c", "done"]);
    expect(items[0].id).toBe("done");
  });

  it("currentItem: the chosen one, even finished; or the first to go on with", () => {
    expect(currentItem({ ...progress, current: "c" })?.id).toBe("c");
    expect(currentItem({ ...progress, current: "done" })?.id).toBe("done");
    expect(currentItem({ ...progress, current: "deleted" })?.id).toBe("b");
    expect(
      currentItem({ ...progress, items: [], current: "" }),
    ).toBeUndefined();
  });
});
