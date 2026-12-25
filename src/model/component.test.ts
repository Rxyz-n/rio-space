import { describe, expect, it } from "vitest";

import { componentSize, ownParts, PARTS, takeParts } from "./component";
import {
  BUILT_IN,
  BUILT_IN_SIZE,
  DEFAULT_SIZE,
  DEFAULT_STYLE,
  solid,
} from "./constants";
import { createCard } from "./templates";

const base = BUILT_IN[0].style;

describe("a card that follows a component", () => {
  it("has nothing of its own while it looks the same, even as a copy", () => {
    expect(ownParts(structuredClone(base), base)).toEqual([]);
  });

  it("owns only what was changed, one text property at a time", () => {
    const style = {
      ...base,
      fills: [solid("#112233")],
      text: { ...base.text, color: "#445566" },
    };
    expect(ownParts(style, base)).toEqual(["fills", "color"]);
    expect(ownParts({ ...base, fills: [] }, base)).toEqual(["fills"]);
  });

  it("keeps its own parts and takes the rest when the component changes", () => {
    const card = { ...base, text: { ...base.text, size: 150 } };
    const next = {
      ...base,
      opacity: 40,
      text: { ...base.text, size: 80, color: "#445566" },
    };
    expect(takeParts(next, card, ownParts(card, base))).toEqual({
      ...base,
      opacity: 40,
      text: { ...base.text, size: 150, color: "#445566" },
    });
  });

  it("takes every part or none", () => {
    expect(takeParts(DEFAULT_STYLE, base, PARTS)).toEqual(base);
    expect(takeParts(DEFAULT_STYLE, base, [])).toEqual(DEFAULT_STYLE);
  });
});

describe("the size of a new card with a component", () => {
  const card = {
    ...createCard("clock", { x: 5, y: 5, w: 300, h: 90 }),
    component: "mine",
  };

  it("is known for every built-in one, whatever its cards are like", () => {
    expect(Object.keys(BUILT_IN_SIZE)).toEqual(BUILT_IN.map((c) => c.id));
    expect(
      componentSize("armor-plate", [{ ...card, component: "armor-plate" }]),
    ).toEqual(BUILT_IN_SIZE["armor-plate"]);
  });

  it("is that of a card that follows it, or the usual one", () => {
    expect(componentSize("mine", [card])).toEqual({ w: 300, h: 90 });
    expect(componentSize("other", [card])).toEqual(DEFAULT_SIZE.empty);
  });
});
