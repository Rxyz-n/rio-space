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

it("a new component keeps the colors its card shows; its cards follow the page again once detached", async () => {
  const { setPalette, createComponent, unlinkCard, getDoc } = await open();
  setPalette({ text: "#f0e0d0", accent: "#e5243b", secondary: "#a0a4ae" });
  const id = createComponent(card);
  const { style } = getDoc().components.find((c) => c.id === id)!;
  expect(style.text).toMatchObject({
    color: "#f0e0d0",
    secondary: "#a0a4ae",
    accent: "#e5243b",
  });
  expect(style.fills[0]).toMatchObject({ color: "#24262d" });
  // The card is the same as its component: nothing changed on it.
  expect(getDoc().cards[0].style).toEqual(style);
  setPalette({ accent: "#3ddc97" });
  expect(getDoc().cards[0].style.text.accent).toBe("#e5243b");
  unlinkCard(card.id);
  expect(getDoc().cards[0].style.text).toMatchObject({
    color: "#f0e0d0",
    accent: "",
  });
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

it("a drag held again once the panel sees it is still one undo step", async () => {
  const { holdDrag, setPalette, undo, getDoc } = await open();
  const { accent } = getDoc().palette;
  // The color picker holds it on the press, before its first color.
  holdDrag();
  setPalette({ accent: "#111111" }, "accent");
  // The panel holds it too, once the pointer is captured.
  holdDrag();
  setPalette({ accent: "#222222" }, "accent");
  undo();
  expect(getDoc().palette.accent).toBe(accent);
});
