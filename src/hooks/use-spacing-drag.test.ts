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

interface Drag {
  onMove: (ev: PointerEvent) => void;
  onEnd: () => void;
}
/** The drag going on. Ended without a drop, as Esc does. */
let drag: Drag;
vi.mock("./use-drag", () => ({
  useDrag: () => (_: PointerEvent, begin: () => Drag) => {
    drag = begin();
  },
}));

vi.mock("preact/hooks", () => ({
  useState: (value: unknown) => [value, () => {}],
}));

beforeEach(() => {
  const storage = { getItem: () => null, setItem() {}, removeItem() {} };
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("sessionStorage", storage);
  vi.stubGlobal("innerWidth", 1400);
  vi.stubGlobal("innerHeight", 900);
  vi.stubGlobal("addEventListener", () => {});
  vi.stubGlobal("document", { addEventListener() {}, hidden: false });
});

it("Esc takes back a drag of a Group's padding, but nothing before it when the padding is as it was", async () => {
  vi.resetModules();
  const store = await import("@/store");
  const actions = await import("@/store/actions");
  const { useSpacingDrag } = await import("./use-spacing-drag");
  await store.init();
  const group = createCard("group", { x: 100, y: 100, w: 400, h: 200 });
  store.commit(() => ({ ...blankPage(), cards: [group] }));
  store.setEditing(true);
  actions.moveCards([group.id], () => ({ x: 300 }));
  const before = store.getDoc();
  const start = useSpacingDrag();
  for (const left of [40, group.style.padding[3]]) {
    const [top, right, bottom] = group.style.padding;
    const e = { currentTarget: { setPointerCapture() {} } };
    start(e as unknown as PointerEvent, () => ({
      onMove: () =>
        actions.setSpacing(
          { padding: [top, right, bottom, left] },
          "padding.3",
          group.id,
        ),
      onEnd() {},
    }));
    drag.onMove({} as PointerEvent);
    drag.onEnd();
    expect(store.getDoc()).toBe(before);
  }
});

it("a drag counts from the number just applied by a field that was being typed in", async () => {
  vi.resetModules();
  const store = await import("@/store");
  const { setSpacing } = await import("@/store/actions");
  const { placeOf } = await import("@/model/group");
  const { useGrab } = await import("./use-spacing-drag");
  await store.init();
  const place = placeOf(store.getDoc(), null, { W: 1400, H: 900 });
  const left: number[] = [];
  const { onPointerDown } = useGrab({
    of: "padding",
    editing: true,
    // Between finding what is under the pointer and the drag, as when the field loses the focus.
    onSelect: () => setSpacing({ padding: [60, 60, 60, 60] }, "padding.all"),
    grabAt: () => ({ place, locked: true, dragging: false }),
    same: () => true,
    onDrag(grab, dx) {
      left.push(grab.place.padding[3] + dx);
      return grab;
    },
  });
  const e = {
    button: 0,
    currentTarget: { setPointerCapture() {} },
    clientX: 0,
  };
  onPointerDown(e as unknown as PointerEvent);
  drag.onMove({ clientX: 4 } as PointerEvent);
  expect(left).toEqual([64]);
});
