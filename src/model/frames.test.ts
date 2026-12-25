import { expect, it } from "vitest";

import { DEFAULT_BORDER, DEFAULT_FRAME } from "./constants";
import { isId, parseDoc } from "./doc";
import { FRAMES } from "./frames";

it("every frame has a name, and a border a layout can keep", () => {
  expect(FRAMES.size).toBeGreaterThan(0);
  for (const [image, { name, border }] of FRAMES) {
    expect(isId(image), image).toBe(true);
    expect(name, image).toBeTruthy();
    const shown = { ...DEFAULT_BORDER, look: "image", image, ...border };
    const frame = { ...DEFAULT_FRAME, borders: [shown] };
    const doc = parseDoc({ version: 5, frame, cards: [] });
    expect(doc?.frame.borders, image).toEqual([shown]);
  }
});
