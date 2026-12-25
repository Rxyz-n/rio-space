import { expect, it } from "vitest";

import { isId } from "./doc";
import { RIO, recolorRio, rioParts } from "./rio";

it("every Rio sticker has an id a card can keep", () => {
  expect(RIO.size).toBeGreaterThan(0);
  expect([...RIO.keys()].filter((id) => !isId(id))).toEqual([]);
  expect(RIO.get("rio-happy")?.name).toBe("Happy");
});

const SVGS = Object.entries(
  import.meta.glob<string>("../assets/rio/*.svg", {
    eager: true,
    query: "?raw",
    import: "default",
  }),
);

it("every Rio sticker has hair, and clothes when they show", () => {
  for (const [file, svg] of SVGS) {
    expect(
      rioParts(svg).map((p) => p.name),
      file,
    ).toEqual(file.includes("curious") ? ["Hair"] : ["Hair", "Clothes"]);
    // The main color of a part is only used by it, so none of it is left behind.
    const shown = recolorRio(svg, {
      "#fee3aa": "#8ec5f4",
      "#4f4a55": "#ffffff",
    });
    expect(shown, file).toContain("#8ec5f4");
    expect(shown, file).not.toMatch(/#fee3aa|#4f4a55/i);
  }
});

it("recolorRio: the shades of a part follow its color, the rest stays", () => {
  const svg = `<path class="hair" fill="#fee3aa"/><stop class="hair" stop-color="#8b573e"/><path class="clothes" fill="#4f4a55"/><path fill="#8b573e"/>`;
  expect(recolorRio(svg, {})).toBe(svg);
  // A gray stays gray, half as bright where the file is.
  expect(recolorRio(svg, { "#fee3aa": "#ffffff80" })).toBe(
    `<path class="hair" fill="#ffffff80"/><stop class="hair" stop-color="#8c8c8c80"/><path class="clothes" fill="#4f4a55"/><path fill="#8b573e"/>`,
  );
});
