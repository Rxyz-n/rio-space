import { beforeEach, expect, it, vi } from "vitest";

import { blankPage, createCard } from "@/model/templates";

vi.mock("@/services/images", () => ({
  preload: async () => {},
  decodeImages: async () => {},
  removeUnused: async () => {},
  shareImages: () => {},
}));

const card = createCard("clock", { x: 0, y: 0, w: 300, h: 200 });

/** A store with one clock. */
async function open() {
  vi.resetModules();
  const store = await import("./index");
  const actions = await import("./actions");
  await store.init();
  store.commit(() => ({ ...blankPage(), cards: [card] }));
  store.setEditing(true);
  return { ...store, ...actions };
}

beforeEach(() => {
  const storage = { getItem: () => null, setItem() {}, removeItem() {} };
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("sessionStorage", storage);
  vi.stubGlobal("innerWidth", 1400);
  vi.stubGlobal("innerHeight", 900);
  vi.stubGlobal("addEventListener", () => {});
  vi.stubGlobal("document", { addEventListener() {}, hidden: false });
});

it("choosing what a card already has keeps the redo history", async () => {
  const { setText, undo, canUndo, canRedo } = await open();
  setText(card.id, { align: "end" });
  undo();
  setText(card.id, { align: card.style.text.align });
  expect([canUndo(), canRedo()]).toEqual([false, true]);
});

it("the text color and the accent color change apart", async () => {
  const { setText, getDoc } = await open();
  const colors = () => {
    const { color, accent } = getDoc().cards[0].style.text;
    return [color, accent];
  };
  setText(card.id, { accent: "#ffc857" });
  expect(colors()).toEqual([card.style.text.color, "#ffc857"]);
  setText(card.id, { color: "#00ff00" });
  expect(colors()).toEqual(["#00ff00", "#ffc857"]);
  setText(card.id, { accent: "" });
  expect(colors()).toEqual(["#00ff00", ""]);
});

it("a place typed for a card that undo has just removed is dropped", async () => {
  const { duplicate, setRect, undo, getDoc, canRedo } = await open();
  const [copy] = duplicate([card]);
  undo();
  setRect(copy, { x: 50 }, "x");
  expect(getDoc().cards).toEqual([card]);
  expect(canRedo()).toBe(true);
});

it("cards moved together stop as a whole at the top left edge", async () => {
  const { duplicate, moveCards, getDoc } = await open();
  const [copy] = duplicate([card]);
  const ids = [card.id, copy];
  moveCards(ids, (box) => ({ x: box.x - 1000, y: box.y + 10 }));
  // The clock was at 0, 0: it may go no further left than its last 24px.
  expect(getDoc().cards.map(({ x, y }) => [x, y])).toEqual([
    [24 - 300, 10],
    [24 - 300 + 24, 34],
  ]);
});

it("moving cards by the keyboard is one undo step", async () => {
  const { duplicate, moveCards, undo, getDoc } = await open();
  const [copy] = duplicate([card]);
  const ids = [card.id, copy];
  for (let i = 0; i < 3; i++)
    moveCards(ids, (box) => ({ x: box.x + 10 }), "nudge");
  expect(getDoc().cards.map((c) => c.x)).toEqual([30, 54]);
  undo();
  expect(getDoc().cards.map((c) => c.x)).toEqual([0, 24]);
});

it("lining cards up is one undo step, and none when they already are", async () => {
  const { duplicate, alignCards, distributeCards, undo, getDoc } = await open();
  const [copy] = duplicate([card]);
  const ids = [card.id, copy];
  const places = () => getDoc().cards.map(({ x, y }) => [x, y]);
  const { gapX, gapY } = getDoc().frame;
  // The copy lies over the clock: lined up, they would pile up, so they go a gap apart.
  alignCards(ids, "x", "end");
  alignCards(ids, "x", "end");
  expect(places()).toEqual([
    [24, 0],
    [24, 200 + gapY],
  ]);
  undo();
  expect(places()).toEqual([
    [0, 0],
    [24, 24],
  ]);
  distributeCards(ids, "x");
  expect(places()).toEqual([
    [0, 0],
    [300 + gapX, 24],
  ]);
});

it("moves the whole layout to the middle of the frame", async () => {
  const { alignLayout, getDoc } = await open();
  const [, right, bottom, left] = getDoc().frame.padding;
  alignLayout("x", "center");
  alignLayout("y", "end");
  const { x, y } = getDoc().cards[0];
  expect(x).toBe(left + Math.round((1400 - left - right - 300) / 2));
  expect(y).toBe(900 - bottom - 200);
});
