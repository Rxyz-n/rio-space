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
