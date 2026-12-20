import { expect, it } from "vitest";

import { SEARCH_ICONS } from "./constants";
import { findIcons } from "./search";

it("findIcons: ignores accents, capitals and spaces", () => {
  expect(findIcons("")).toEqual(Object.keys(SEARCH_ICONS));
  expect(findIcons(" GOOGLE ")).toEqual(["google", "googlemaps"]);
  for (const text of ["coc", "coc coc", "coccoc", "Cốc"])
    expect(findIcons(text)).toEqual(["coccoc"]);
  expect(findIcons("nothing")).toEqual([]);
});

it("every icon has its file, and the other way around", () => {
  const files = Object.keys(import.meta.glob("../assets/brand-logos/*.svg"));
  const names = files.map((path) => path.split("/").at(-1)!.slice(0, -4));
  expect(["magnifier", ...names].sort()).toEqual(
    Object.keys(SEARCH_ICONS).sort(),
  );
});
