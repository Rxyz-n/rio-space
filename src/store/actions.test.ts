import { beforeEach, expect, it, vi } from "vitest";

import { rectOf } from "@/layout/place";
import { DEFAULT_BORDER } from "@/model/constants";
import { insideGroup } from "@/model/group";
import { blankPage, createCard } from "@/model/templates";
import type { CardType, Four } from "@/model/types";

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

it("so does choosing what the page already has", async () => {
  const { setPalette, setSpacing, undo, canUndo, canRedo, getDoc } =
    await open();
  setPalette({ text: "#aabbcc" });
  undo();
  setSpacing({ padding: [...getDoc().frame.padding] }, "padding");
  setPalette({ text: getDoc().palette.text });
  expect([canUndo(), canRedo()]).toEqual([false, true]);
});

it("a new component keeps the colors its card shows; its cards keep them once detached", async () => {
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
    accent: "#e5243b",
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

it("a card's own accent color stays once it is detached or its component deleted", async () => {
  const {
    setText,
    createComponent,
    deleteComponent,
    unlinkCard,
    undo,
    getDoc,
  } = await open();
  const id = createComponent(getDoc().cards[0]);
  setText(card.id, { accent: "#3ddc97" });
  unlinkCard(card.id);
  expect(getDoc().cards[0].style.text.accent).toBe("#3ddc97");
  undo();
  deleteComponent(id);
  expect(getDoc().cards[0]).toMatchObject({ component: null });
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

it("cards moved together keep their shape, also out of the frame", async () => {
  const { duplicate, moveCards, getDoc } = await open();
  const [copy] = duplicate([card]);
  const ids = [card.id, copy];
  moveCards(ids, (box) => ({ x: box.x - 1000, y: box.y + 10 }));
  expect(getDoc().cards.map(({ x, y }) => [x, y])).toEqual([
    [-1000, 10],
    [-976, 34],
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

/** Two clocks side by side with a sticker stuck to the first, another card between them in layer order, and one on top. */
async function openGroup() {
  const store = await open();
  const second = createCard("note", { x: 320, y: 40, w: 200, h: 200 });
  const between = createCard("todo", { x: 700, y: 0, w: 200, h: 200 });
  const top = createCard("search", { x: 700, y: 400, w: 200, h: 50 });
  const sticker = createCard("sticker", { x: 260, y: -20, w: 80, h: 60 });
  store.commit((d) => ({
    ...d,
    cards: [card, sticker, between, second, top],
  }));
  store.lockSticker(sticker.id, card.id);
  const at = (id: string) => store.getDoc().cards.find((c) => c.id === id)!;
  const order = () => store.getDoc().cards.map((c) => c.id);
  /** Where a card is on the page. */
  const onPage = (id: string) => {
    const c = at(id);
    const group = c.group ? insideGroup(at(c.group)) : { x: 0, y: 0 };
    return [c.x + group.x, c.y + group.y, c.w, c.h];
  };
  return { ...store, second, between, top, sticker, at, order, onPage };
}

it("grouping cards then ungrouping them leaves each where it was on screen", async () => {
  const s = await openGroup();
  const ids = [card.id, s.second.id, s.between.id, s.top.id, s.sticker.id];
  const before = ids.map(s.onPage);
  const id = s.groupCards([card.id, s.second.id]);
  // 16px around both, but not past the top left edges of the page.
  expect(s.at(id)).toMatchObject({ x: 0, y: 0, w: 536, h: 256 });
  expect(s.at(card.id)).toMatchObject({ group: id, x: 0, y: 0 });
  expect(ids.map(s.onPage)).toEqual(before);
  // In the place of the topmost card, with the sticker, still stuck to its card, over it.
  expect(s.order()).toEqual([
    card.id,
    s.between.id,
    s.second.id,
    id,
    s.sticker.id,
    s.top.id,
  ]);
  expect(s.at(s.sticker.id)).toMatchObject({
    data: { lock: { card: card.id } },
  });

  // Its cards go with it, without changing themselves.
  s.moveCards([id], ({ x }) => ({ x: x + 100 }));
  expect(s.at(card.id)).toMatchObject({ x: 0, y: 0 });
  s.moveCards([id], ({ x }) => ({ x: x - 100 }));

  s.ungroup([id]);
  expect(ids.map(s.onPage)).toEqual(before);
  expect(s.getDoc().cards.every((c) => c.group === null)).toBe(true);
  // Over the empty Group, or it would cover them.
  expect(s.order()).toEqual([
    s.between.id,
    id,
    card.id,
    s.second.id,
    s.sticker.id,
    s.top.id,
  ]);
});

it("grouping is one undo step", async () => {
  const s = await openGroup();
  const { cards } = s.getDoc();
  s.groupCards([card.id, s.second.id]);
  s.undo();
  expect(s.getDoc().cards).toEqual(cards);
  expect(s.groupCards([s.sticker.id])).toBe("");
  expect(s.canRedo()).toBe(true);
});

it("a Group chosen with other cards takes them in, and grows to hold them; none of them moves", async () => {
  const s = await openGroup();
  const id = s.groupCards([card.id]);
  s.setLabel(id, { title: "RIO" });
  s.setStyle(id, { borders: [{ ...DEFAULT_BORDER, width: 4 }] });
  const ids = [card.id, s.second.id, s.top.id];
  const before = ids.map(s.onPage);
  expect(s.groupCards([id, s.second.id, s.top.id])).toBe(id);
  expect(ids.map(s.onPage)).toEqual(before);
  expect(ids.map((c) => s.at(c).group)).toEqual([id, id, id]);
  // Its left and top edges stay; 16px and the border after the last card.
  expect(s.at(id)).toMatchObject({
    x: 0,
    y: 0,
    w: 900 + 16 + 4,
    h: 450 + 16 + 4,
  });
});

it("a card taken out of a Group stays where it is on screen, the others stay in", async () => {
  const s = await openGroup();
  const id = s.groupCards([card.id, s.second.id]);
  const before = s.onPage(card.id);
  s.ungroup([card.id]);
  expect(s.at(card.id).group).toBeNull();
  expect(s.onPage(card.id)).toEqual(before);
  expect(s.at(s.second.id).group).toBe(id);
});

it("deleting or copying a Group does the same to its cards", async () => {
  const s = await openGroup();
  const id = s.groupCards([card.id, s.second.id]);
  const [copy] = s.duplicate([s.at(id)]);
  expect(s.at(copy)).toMatchObject({ x: 24, y: 24 });
  const inside = (group: string) =>
    s
      .getDoc()
      .cards.filter((c) => c.group === group)
      .map(({ type, x, y }) => [type, x, y]);
  expect(inside(copy)).toEqual(inside(id));
  expect(new Set(s.order()).size).toBe(s.order().length);
  s.remove([id]);
  expect(inside(id)).toEqual([]);
  expect(inside(copy)).toHaveLength(2);
  expect(s.at(card.id)).toBeUndefined();
  s.undo();
  expect(inside(id)).toHaveLength(2);
  // A copy of one card in it stays in it.
  const [one] = s.duplicate([s.at(card.id)]);
  expect(s.at(one)).toMatchObject({ group: id, x: 24, y: 24 });
});

it("the page's spacing and alignment leave the cards in a Group alone", async () => {
  const s = await openGroup();
  const id = s.groupCards([card.id, s.second.id]);
  const inside = () => [card.id, s.second.id].map((c) => rectOf(s.at(c)));
  const before = inside();
  s.setSpacing({ padding: [40, 40, 40, 40] }, "padding");
  s.alignLayout("y", "end");
  expect(inside()).toEqual(before);
  expect(s.at(id).y).not.toBe(0);
});

it("cards in a Group line up by its padding and gaps, and can go out of its sight", async () => {
  const s = await openGroup();
  const ids = [card.id, s.second.id];
  const id = s.groupCards(ids);
  s.setRect(id, { x: 300, y: 200, w: 800 });
  const places = () => ids.map((c) => [s.at(c).x, s.at(c).y]);
  // The Group's own gap, not the page's.
  s.distributeCards(ids, "x");
  expect(places()).toEqual([
    [0, 0],
    [300 + 12, 40],
  ]);
  s.setStyle(id, { gapX: 30 });
  s.distributeCards(ids, "x");
  expect(places()[1]).toEqual([300 + 30, 40]);
  s.moveCards(ids, ({ x }) => ({ x: x + 5000 }));
  expect(places()).toEqual([
    [5000, 0],
    [5000 + 330, 40],
  ]);
  expect(s.at(card.id).group).toBe(id);
});

/** A Group, 400 by 300 with a padding of 16, and cards in it: one at its left padding, one at its right, a row from one to the other, and one on its own. */
async function openFilled() {
  const store = await open();
  const plain = createCard("group", { x: 100, y: 100, w: 400, h: 300 });
  const group = {
    ...plain,
    style: { ...plain.style, padding: [16, 16, 16, 16] as Four, borders: [] },
  };
  const inside = [
    { x: 16, y: 16, w: 100, h: 50 },
    { x: 304, y: 100, w: 80, h: 40 },
    { x: 16, y: 200, w: 178, h: 40 },
    { x: 206, y: 200, w: 178, h: 40 },
    { x: 150, y: 75, w: 50, h: 24 },
  ].map((r) => ({ ...createCard("note", r), group: group.id }));
  store.commit((d) => ({ ...d, cards: [...inside, group] }));
  const ids = inside.map((c) => c.id);
  const at = (id: string) => store.getDoc().cards.find((c) => c.id === id)!;
  /** Left edge and width of each. */
  const across = () => ids.map((id) => [at(id).x, at(id).w]);
  return { ...store, id: group.id, group, ids, at, across };
}

it("cards in a Group keep their size when it is resized; those at its right padding follow its edge", async () => {
  const s = await openFilled();
  const before = s.across();
  s.setRect(s.id, { w: 500 });
  expect(s.across()).toEqual([
    [16, 100],
    [404, 80],
    [16, 178],
    [206, 178],
    [150, 50],
  ]);
  // Smaller than they are together: cut off, and there again once it is large enough.
  s.setRect(s.id, { w: 300 }, "w");
  expect(s.across().slice(2, 4)).toEqual([
    [16, 178],
    [206, 178],
  ]);
  s.undo();
  s.undo();
  expect(s.across()).toEqual(before);
  // Moving it changes nothing in it.
  s.moveCards([s.id], ({ x }) => ({ x: x + 50 }));
  expect(s.across()).toEqual(before);
});

it("cards cut off by a smaller Group are back in place once it is as large again, in another run", async () => {
  const s = await openFilled();
  const places = () => s.ids.map((id) => ({ ...s.at(id) }));
  const before = places();
  s.setRect(s.id, { w: 100, h: 60 });
  s.setRect(s.id, { w: 400, h: 300 });
  expect(places()).toEqual(before);
});

it("a Group's padding, gap and border move its cards, back too in the same run", async () => {
  const s = await openFilled();
  const before = s.across();
  const pad = (n: number) =>
    s.setStyle(s.id, { padding: [n, n, n, n] }, "padding");
  pad(26);
  expect(s.across()).toEqual([
    [26, 100],
    [294, 80],
    [26, 168],
    [206, 168],
    [150, 50],
  ]);
  pad(190);
  pad(16);
  expect(s.across()).toEqual(before);

  s.setStyle(s.id, { gapX: 32 });
  expect(s.across().slice(2, 4)).toEqual([
    [16, 168],
    [216, 168],
  ]);
  s.undo();
  s.setStyle(s.id, { borders: [{ ...DEFAULT_BORDER, width: 5 }] });
  expect(s.across()[1]).toEqual([294, 80]);
});

it("a gap dragged in a Group is the Group's, and leaves its other gap alone", async () => {
  const s = await openFilled();
  const { frame } = s.getDoc();
  s.setSpacing({ gapX: 32 }, "gapX", s.id);
  expect(s.getDoc().frame).toBe(frame);
  expect(s.at(s.id).style).toMatchObject({ gapX: 32, gapY: null });
  expect(s.across().slice(2, 4)).toEqual([
    [16, 168],
    [216, 168],
  ]);
});

it("the page's gap leaves the cards in a Group alone", async () => {
  const s = await openFilled();
  const before = s.across();
  s.setSpacing({ gapX: 32, gapY: 32 }, "gap");
  expect(s.across()).toEqual(before);
});

it("a Group that grows to take in a card doesn't move those it has", async () => {
  const s = await openFilled();
  const before = s.across();
  const out = createCard("clock", { x: 600, y: 100, w: 100, h: 100 });
  s.commit((d) => ({ ...d, cards: [...d.cards, out] }));
  s.groupCards([s.id, out.id]);
  expect(s.at(s.id).w).toBeGreaterThan(400);
  expect(s.across()).toEqual(before);
});

it("a card put in a Group keeps its look", async () => {
  const s = await openGroup();
  s.setStyle(card.id, { borders: [DEFAULT_BORDER], blur: 20 });
  const looks = () => [card.id, s.second.id].map((id) => s.at(id).style);
  const before = looks();
  s.groupCards([card.id, s.second.id]);
  expect(looks()).toEqual(before);
});

it("a widget added to a Group goes in a free place there, made to fit; a sticker goes on the page", async () => {
  const s = await openFilled();
  const add = (type: CardType) =>
    s.at(s.addCard(type, s.getDoc(), { W: 1400, H: 900 }, undefined, s.id));
  s.ungroup([s.id]);
  // The room inside the padding: 368 by 268.
  const search = add("search");
  expect(search).toMatchObject({ group: s.id, x: 16, y: 16, w: 368, h: 54 });
  // A gap below the first one.
  expect(add("battery")).toMatchObject({ group: s.id, x: 16, y: 82 });
  expect(add("sticker").group).toBeNull();

  // Full: it grows down, and what is in it stays.
  expect(s.at(s.id).h).toBe(300);
  expect(add("clock")).toMatchObject({ x: 16, y: 250, w: 368, h: 252 });
  expect(s.at(s.id)).toMatchObject({ y: 100, h: 250 + 252 + 16 });
  expect(s.at(search.id)).toMatchObject({ y: 16, w: 368, h: 54 });
  s.undo();
  expect(s.at(s.id).h).toBe(300);
});

it("moves what is in a Group to its middle, together", async () => {
  const s = await openFilled();
  s.ungroup(s.ids.slice(1));
  s.alignLayout("x", "center", s.id);
  s.alignLayout("y", "end", s.id);
  expect(rectOf(s.at(s.ids[0]))).toEqual({ x: 150, y: 234, w: 100, h: 50 });
  expect(s.at(s.ids[1]).x).toBe(404);
});

it("a Group made at the edges of the page stays on it, with a padding its cards keep to", async () => {
  const s = await openGroup();
  const wide = createCard("clock", { x: 12, y: 12, w: 1376, h: 100 });
  s.commit((d) => ({ ...d, cards: [wide] }));
  const id = s.groupCards([wide.id]);
  expect(s.at(id)).toMatchObject({ x: 0, y: 0, w: 1400, h: 128 });
  expect(s.at(id).style.padding).toEqual([12, 12, 16, 12]);
  expect(s.onPage(wide.id)).toEqual([12, 12, 1376, 100]);
});

it("an empty card in a Group that gets what can't be in one goes over the Group", async () => {
  for (const type of ["sticker", "pet", "group"] as const) {
    const s = await openGroup();
    const empty = createCard("empty", { x: 100, y: 500, w: 200, h: 100 });
    s.commit((d) => ({ ...d, cards: [empty, ...d.cards] }));
    const id = s.groupCards([empty.id, s.second.id]);
    s.setWidget(empty.id, type);
    expect(s.at(empty.id)).toMatchObject({ type, group: null });
    expect(s.order().indexOf(empty.id)).toBe(s.order().indexOf(id) + 1);
    s.undo();
    expect(s.at(empty.id)).toMatchObject({ type: "empty", group: id });
  }
});

it("a card in a Group that is already in front, or in place, leaves nothing to undo", async () => {
  const s = await openFilled();
  const last = s.ids.at(-1)!;
  const other = createCard("clock", { x: 700, y: 0, w: 100, h: 100 });
  s.commit((d) => ({ ...d, cards: [...d.cards, other] }));
  s.setRect(last, { x: 5000 });
  const before = s.getDoc();
  s.setRect(last, { x: 5000 });
  s.toLayer(last, "front");
  s.toLayer(s.ids[0], "back");
  expect(s.getDoc()).toBe(before);
});

it("a card dropped into a Group goes over its cards where it is on screen, with its sticker, in one undo step", async () => {
  const s = await openGroup();
  const id = s.groupCards([s.second.id]);
  s.setRect(id, { x: 600, y: 300, w: 400, h: 300 });
  const { cards } = s.getDoc();
  const [clock, bow] = [card.id, s.sticker.id].map(s.onPage);
  s.dropCards([card.id], id, [650, 320]);
  expect(s.at(card.id).group).toBe(id);
  expect(s.onPage(card.id)).toEqual([
    clock[0] + 650,
    clock[1] + 320,
    ...clock.slice(2),
  ]);
  const inside = s.getDoc().cards.filter((c) => c.group === id);
  expect(inside.at(-1)!.id).toBe(card.id);
  // The sticker went along, still stuck to it, and is above the Group.
  expect(s.at(s.sticker.id)).toMatchObject({
    x: bow[0] + 650,
    y: bow[1] + 320,
    data: { lock: { card: card.id } },
  });
  expect(s.order().indexOf(s.sticker.id)).toBe(s.order().indexOf(id) + 1);
  s.undo();
  expect(s.getDoc().cards).toEqual(cards);
});

it("a card dropped out of a Group, on the page or into another Group, keeps its place on screen", async () => {
  const s = await openGroup();
  const id = s.groupCards([card.id, s.second.id]);
  const other = s.groupCards([s.top.id]);
  const before = s.onPage(s.second.id);
  const moved = (dx: number, dy: number) => [
    before[0] + dx,
    before[1] + dy,
    ...before.slice(2),
  ];
  s.dropCards([s.second.id], null, [0, 400]);
  expect(s.at(s.second.id).group).toBeNull();
  expect(s.onPage(s.second.id)).toEqual(moved(0, 400));
  expect(s.order().indexOf(s.second.id)).toBe(s.order().indexOf(id) + 1);
  expect(s.at(card.id).group).toBe(id);
  s.undo();
  s.dropCards([s.second.id], other, [390, 370]);
  expect(s.at(s.second.id).group).toBe(other);
  expect(s.onPage(s.second.id)).toEqual(moved(390, 370));
});

it("a sticker stuck to a card in a Group goes with it, and with the Group", async () => {
  const s = await openGroup();
  const id = s.groupCards([card.id, s.second.id]);
  const [x, y] = s.onPage(s.sticker.id);
  const isAt = (dx: number, dy: number, sticker = s.sticker.id) =>
    expect(s.onPage(sticker).slice(0, 2)).toEqual([x + dx, y + dy]);
  s.moveCards([id], (box) => ({ x: box.x + 100, y: box.y + 50 }));
  isAt(100, 50);
  s.moveCards([card.id], (box) => ({ x: box.x + 30 }));
  isAt(130, 50);
  s.dropCards([card.id], null, [0, 500]);
  isAt(130, 550);
  expect(s.order().indexOf(s.sticker.id)).toBeGreaterThan(
    s.order().indexOf(card.id),
  );
  s.undo();
  // Copied and deleted with the Group, and in front with it.
  const [copy] = s.duplicate([s.at(id)]);
  const last = s.getDoc().cards.at(-1)!;
  expect(last.type).toBe("sticker");
  isAt(154, 74, last.id);
  s.remove([copy]);
  expect(s.at(last.id)).toBeUndefined();
  s.toLayer(id, "front");
  expect(s.order().slice(-2)).toEqual([id, s.sticker.id]);
  // A layer inside the Group is no matter of the page.
  const outside = () => s.getDoc().cards.filter((c) => !c.group);
  const before = outside();
  s.toLayer(card.id, "front");
  expect(outside()).toEqual(before);
  s.remove([card.id]);
  expect(s.at(s.sticker.id)).toBeUndefined();
});

/** A Group with a 4px border, a label of 32px and a different padding on each side, and two clocks in it. */
async function openFit(
  at: { x: number; y: number },
  a: [number, number, number, number],
  b: [number, number, number, number],
) {
  const store = await open();
  const group = createCard("group", { ...at, w: 600, h: 500 });
  group.style = {
    ...group.style,
    padding: [10, 20, 30, 40],
    borders: [{ ...DEFAULT_BORDER, width: 4 }],
  };
  group.label = { ...group.label, title: "A" };
  const inside = [a, b].map(([x, y, w, h]) => ({
    ...createCard("clock", { x, y, w, h }),
    group: group.id,
  }));
  store.commit((d) => ({ ...d, cards: [group, ...inside] }));
  const cards = () => store.getDoc().cards.map(rectOf);
  /** Where the clocks are on the page. */
  const onScreen = () => {
    const [g, ...rest] = store.getDoc().cards;
    const corner = insideGroup(g);
    return rest.map((c) => [corner.x + c.x, corner.y + c.y, c.w, c.h]);
  };
  return { ...store, id: group.id, cards, onScreen };
}

it("fitting a Group closes it around its cards, which stay where they are, in one step to undo", async () => {
  const s = await openFit(
    { x: 100, y: 100 },
    [90, 60, 100, 80],
    [200, 60, 120, 50],
  );
  const [before, screen] = [s.cards(), s.onScreen()];
  s.fitGroup(s.id);
  // The border and the padding, and above also the label.
  expect(s.cards()[0]).toEqual({ x: 150, y: 150, w: 298, h: 160 });
  expect(s.cards()[1]).toMatchObject({ x: 40, y: 10 });
  expect(s.onScreen()).toEqual(screen);
  // It fits already: not one more step.
  s.fitGroup(s.id);
  s.undo();
  expect(s.cards()).toEqual(before);
});

it("fitting a Group shows all of a card that was cut off, and doesn't take along one at the right padding", async () => {
  // Inside it is 592 by 460. The first ends right at the padding, the second goes past it and below.
  const s = await openFit(
    { x: 100, y: 100 },
    [200, 10, 372, 80],
    [40, 102, 660, 400],
  );
  const screen = s.onScreen();
  s.fitGroup(s.id);
  expect(s.cards()[0]).toEqual({ x: 100, y: 100, w: 728, h: 572 });
  expect(s.onScreen()).toEqual(screen);
});

it("fitting a Group at the corner of the page keeps it there, and moves its cards in to the padding", async () => {
  const s = await openFit({ x: 0, y: 0 }, [0, 0, 100, 80], [112, 0, 100, 80]);
  s.fitGroup(s.id);
  expect(s.cards()).toEqual([
    { x: 0, y: 0, w: 280, h: 160 },
    { x: 40, y: 10, w: 100, h: 80 },
    { x: 152, y: 10, w: 100, h: 80 },
  ]);
});

it("pasted cards go a step further each time, and back in place once cut", async () => {
  const { copy, paste, remove, undo, getDoc } = await open();
  expect(paste(null)).toEqual([]);
  copy([card.id]);
  paste(null);
  paste(null);
  expect(getDoc().cards.map(({ x, y }) => [x, y])).toEqual([
    [0, 0],
    [24, 24],
    [48, 48],
  ]);
  undo();
  expect(getDoc().cards).toHaveLength(2);
  remove(getDoc().cards.map((c) => c.id));
  const [id] = paste(null);
  expect(getDoc().cards).toEqual([{ ...card, id }]);
});

it("on another page, cards are pasted where they were, with their component", async () => {
  const s = await openGroup();
  s.createComponent(s.at(card.id));
  s.setStyle(card.id, { opacity: 50 });
  s.groupCards([card.id, s.second.id]);
  const before = s.onPage(card.id);
  const [own] = s.getDoc().components.slice(-1);
  s.copy([card.id]);
  const blank = blankPage();
  const other = { ...own, id: "other" };
  s.commit(() => ({ ...blank, components: [...blank.components, other] }));
  const [id] = s.paste(null);
  expect(s.at(id)).toMatchObject({ group: null, component: own.id });
  expect(s.onPage(id)).toEqual(before);
  expect(s.getDoc().components.at(-1)).toEqual({
    ...own,
    name: `${own.name} 2`,
  });
  // The sticker came along, stuck to the copy.
  const sticker = s.getDoc().cards.find((c) => c.type === "sticker")!;
  expect(sticker).toMatchObject({ data: { lock: { card: id } } });

  // A page that has the component: its look, but for what the card has on its own.
  const style = { ...own.style, radius: [9, 9, 9, 9] as Four };
  s.commit(() => ({ ...blank, components: [{ ...own, style }] }));
  const [again] = s.paste(null);
  expect(s.getDoc().components).toHaveLength(1);
  expect(s.at(again).style).toEqual({ ...style, opacity: 50 });
});

it("cards pasted into a Group are in sight there, and stickers stay on the page", async () => {
  const s = await openGroup();
  const id = s.groupCards([card.id, s.second.id]);
  s.copy([s.between.id, s.top.id]);
  const pasted = s.paste(id);
  expect(pasted.map((c) => s.at(c).group)).toEqual([id, id]);
  const area = insideGroup(s.at(id));
  const [x, y] = s.onPage(pasted[0]);
  expect(x + 200).toBeLessThanOrEqual(area.x + area.w);
  expect(y).toBeGreaterThanOrEqual(area.y);
  s.unlockSticker(s.sticker.id);
  s.copy([s.sticker.id]);
  expect(s.at(s.paste(id)[0])).toMatchObject({ group: null, x: 284, y: 4 });
  // A Group is not put in another one.
  s.copy([id]);
  const [group] = s.paste(id);
  expect(s.at(group).group).toBeNull();
  expect(s.getDoc().cards.filter((c) => c.group === group)).toHaveLength(4);
});

it("a stuck sticker pasted alone is stuck to the same card, or to none on another page", async () => {
  const s = await openGroup();
  s.copy([s.sticker.id]);
  s.moveCards([card.id], ({ x }) => ({ x: x + 100 }));
  const [id] = s.paste(null);
  expect(s.at(id)).toMatchObject({ x: 384, y: 4 });
  expect(s.at(id)).toMatchObject({ data: { lock: { card: card.id } } });
  s.commit(blankPage);
  const [alone] = s.paste(null);
  expect(s.at(alone)).toMatchObject({ x: 260, y: -20, data: { lock: null } });
});

it("a pet is pasted only on a page without one", async () => {
  const { addCard, copy, paste, remove, getDoc } = await open();
  const id = addCard("pet", getDoc(), { W: 1920, H: 991 });
  copy([id]);
  expect(paste(null)).toEqual([]);
  copy([card.id, id]);
  expect(paste(null)).toHaveLength(1);
  remove([id]);
  expect(paste(null)).toHaveLength(2);
});
