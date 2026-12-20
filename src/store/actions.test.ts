import { beforeEach, expect, it, vi } from "vitest";

import { blankPage, createCard } from "@/model/templates";
import type { CardOf } from "@/model/types";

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
  const clock = () => store.getDoc().cards[0] as CardOf<"clock">;
  return { ...store, ...actions, clock };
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

it("hiding a part twice is one undo step", async () => {
  const { hidePart, clock, undo, canUndo } = await open();
  hidePart(clock(), "date");
  hidePart(clock(), "date");
  expect(clock().data.parts[1].visible).toBe(false);
  undo();
  expect(clock().data.parts[1].visible).toBe(true);
  expect(canUndo()).toBe(false);
});

it("choosing what a card already has keeps the redo history", async () => {
  const { setText, undo, canUndo, canRedo } = await open();
  setText(card.id, { align: "end" });
  undo();
  setText(card.id, { align: card.style.text.align });
  expect([canUndo(), canRedo()]).toEqual([false, true]);
});

it("a card's parts follow the component it is given", async () => {
  const { linkCard, setData, undo, clock } = await open();
  const own = { color: "#ffc857", size: 60, valign: "start", opacity: 50 };
  const [time, date] = clock().data.parts;
  setData<"clock">(card.id, {
    parts: [{ ...time, own: own as typeof time.own }, date],
  });
  const text = { ...card.style.text, color: "#ff00ff", size: 120 };
  linkCard(card.id, {
    id: "pink",
    name: "Pink",
    style: { ...card.style, text },
  });
  expect(clock().style.text).toEqual(text);
  // Its opacity comes on top of the card's, so it stays.
  expect(clock().data.parts.map((p) => p.own)).toEqual([{ opacity: 50 }, {}]);
  undo();
  expect(clock().data.parts[0].own).toEqual(own);
});
