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

it("a text color also replaces the accent, which has no field of its own", async () => {
  const { setText, setStyle, setWidget, getDoc } = await open();
  const accented = () =>
    setStyle(card.id, { text: { ...card.style.text, accent: "#ffc857" } });
  const colors = () => {
    const { color, accent } = getDoc().cards[0].style.text;
    return [color, accent];
  };
  accented();
  setText(card.id, { size: 120 });
  expect(colors()).toEqual([card.style.text.color, "#ffc857"]);
  setText(card.id, { color: "#00ff00" });
  expect(colors()).toEqual(["#00ff00", ""]);
  // Its numbers would be blue again without one.
  setWidget(card.id, "system");
  accented();
  setText(card.id, { color: "#00ff00" });
  expect(colors()).toEqual(["#00ff00", "#00ff00"]);
});
