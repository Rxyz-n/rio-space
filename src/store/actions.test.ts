import { beforeEach, expect, it, vi } from "vitest";

import { blankPage, createCard } from "@/model/templates";

vi.mock("@/services/images", () => ({
  preload: async () => {},
  decodeFrame: async () => {},
  decodeImages: async () => {},
  framePicture: () => ({ url: "" }),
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

it("a pet is not copied, alone or with other cards", async () => {
  const { addCard, duplicate, getDoc, canUndo } = await open();
  const id = addCard("pet", getDoc(), { W: 1920, H: 991 });
  const pet = getDoc().cards.find((c) => c.id === id)!;
  const before = getDoc();
  expect(duplicate([pet])).toEqual([id]);
  expect(getDoc()).toBe(before);
  expect(duplicate([card, pet])).toHaveLength(1);
  expect(getDoc().cards.map((c) => c.type)).toEqual([
    card.type,
    "pet",
    card.type,
  ]);
  expect(canUndo()).toBe(true);
});

it("a pet's bed keeps its color once its card is detached", async () => {
  const { setWidget, setText, createComponent, unlinkCard, getDoc } =
    await open();
  setWidget(card.id, "pet");
  createComponent(getDoc().cards[0]);
  setText(card.id, { accent: "#3ddc97" });
  unlinkCard(card.id);
  expect(getDoc().cards[0].style.text.accent).toBe("#3ddc97");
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

/** The clock with a sticker stuck over its top right corner, and a free card. */
async function openStuck() {
  const store = await open();
  const sticker = createCard("sticker", { x: 260, y: -20, w: 80, h: 60 });
  const other = createCard("note", { x: 600, y: 0, w: 200, h: 200 });
  store.commit((d) => ({ ...d, cards: [...d.cards, sticker, other] }));
  store.lockSticker(sticker.id, card.id);
  const at = (id: string) => store.getDoc().cards.find((c) => c.id === id);
  return { ...store, sticker, other, at };
}

it("a stuck sticker follows its card when it moves, is resized and undone", async () => {
  const { moveCards, setRect, undo, at, sticker } = await openStuck();
  moveCards([card.id], ({ x }) => ({ x: x + 100 }));
  expect(at(sticker.id)).toMatchObject({ x: 360, y: -20 });
  // Stuck at the top right corner: the card grows to the right, so does the sticker.
  setRect(card.id, { w: 400 });
  expect(at(sticker.id)).toMatchObject({ x: 460, y: -20 });
  undo();
  undo();
  expect(at(sticker.id)).toMatchObject({ x: 260, y: -20 });
});

it("a stuck sticker goes with its card when the gaps or padding change, without counting itself", async () => {
  const { setSpacing, at, sticker, getDoc } = await openStuck();
  const [top, right, bottom] = getDoc().frame.padding;
  setSpacing({ padding: [top, right, bottom, 40] }, "padding");
  const { x } = at(card.id)!;
  expect(at(sticker.id)!.x).toBe(x + 260);
});

it("deleting or copying a card does the same to its stickers", async () => {
  const { duplicate, remove, getDoc, at, sticker } = await openStuck();
  const [copy] = duplicate([at(card.id)!]);
  const stickers = getDoc().cards.filter((c) => c.type === "sticker");
  expect(
    stickers.map((c) => c.type === "sticker" && c.data.lock?.card),
  ).toEqual([card.id, copy]);
  expect(stickers[1]).toMatchObject({ x: 284, y: 4 });
  remove([card.id]);
  expect(at(sticker.id)).toBeUndefined();
  expect(getDoc().cards).toHaveLength(3);
});

it("a card's stickers keep their side of it when it changes layer", async () => {
  const { commit, lockSticker, toLayer, getDoc, sticker, other } =
    await openStuck();
  const under = createCard("sticker", { x: 0, y: -40, w: 80, h: 60 });
  // Under the clock.
  commit((d) => ({ ...d, cards: [under, ...d.cards] }));
  lockSticker(under.id, card.id);
  const order = () => getDoc().cards.map((c) => c.id);
  toLayer(card.id, "front");
  expect(order()).toEqual([other.id, under.id, card.id, sticker.id]);
  toLayer(card.id, "back");
  expect(order()).toEqual([under.id, card.id, sticker.id, other.id]);
});

it("a sticker that takes another shape stays inside the frame's padding, or no further out than it was", async () => {
  const { commit, setSticker, getDoc } = await open();
  const near = createCard("sticker", { x: 12, y: 12, w: 160, h: 120 });
  const out = createCard("sticker", { x: -50, y: 300, w: 160, h: 120 });
  const low = createCard("sticker", { x: 600, y: 760, w: 160, h: 120 });
  const mid = createCard("sticker", { x: 600, y: 300, w: 160, h: 120 });
  commit((d) => ({ ...d, cards: [near, out, low, mid] }));
  // Cat ears are 400 × 64; the low one is given a tall shape.
  setSticker(near.id, { file: "cat-ears", image: "" }, 400 / 64);
  setSticker(out.id, { file: "cat-ears", image: "" }, 400 / 64);
  setSticker(low.id, { file: "cat-ears", image: "" }, 64 / 400);
  setSticker(mid.id, { file: "cat-ears", image: "" }, 400 / 64);
  expect(getDoc().cards.map(({ x, y, w, h }) => [x, y, w, h])).toEqual([
    [12, 45, 346, 55],
    [-50, 333, 346, 55],
    // The window is 900 high, with 12 of padding.
    [653, 542, 55, 346],
    [507, 333, 346, 55],
  ]);
});

it("a pet's bed stands on the bottom of a card that was there, unless the user has set the card otherwise", async () => {
  const { setWidget, setStyle, setText, getDoc } = await open();
  const look = () => {
    const { padding, text } = getDoc().cards[0].style;
    return [padding, text.align, text.valign];
  };
  const before = look();
  const { style } = createCard("pet", card);
  setWidget(card.id, "empty");
  setWidget(card.id, "pet");
  expect(look()).toEqual([style.padding, style.text.align, style.text.valign]);
  setWidget(card.id, "clock");
  expect(look()).toEqual(before);
  setStyle(card.id, { padding: [4, 4, 4, 4] });
  setText(card.id, { align: "end" });
  setWidget(card.id, "pet");
  expect(look()).toEqual([[4, 4, 4, 4], "end", style.text.valign]);
});

it("a card keeps the look of its component when it gets a pet", async () => {
  const { setWidget, createComponent, getDoc } = await open();
  createComponent(card);
  const { style } = getDoc().cards[0];
  setWidget(card.id, "pet");
  expect(getDoc().cards[0].style).toEqual(style);
});
