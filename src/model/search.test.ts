import { expect, it } from "vitest";

import { findIcons, SEARCH_ICONS } from "./search";

it("findIcons: ignores accents, capitals and spaces", () => {
  expect(findIcons("")).toEqual(Object.keys(SEARCH_ICONS));
  expect(findIcons(" GOOGLE ")).toEqual(["google", "googlemaps"]);
  for (const text of ["coc", "coc coc", "coccoc", "Cốc"])
    expect(findIcons(text)).toEqual(["coccoc"]);
  expect(findIcons("nothing")).toEqual([]);
});

it("every logo has a title, which is its name", () => {
  const untitled = Object.entries(SEARCH_ICONS).filter(
    ([id, name]) => id === name,
  );
  expect(untitled).toEqual([]);
  expect(SEARCH_ICONS.coccoc).toBe("Cốc Cốc");
});
