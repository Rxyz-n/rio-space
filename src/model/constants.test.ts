import { expect, it } from "vitest";

import { WIDGET_GROUPS, WIDGET_NAMES } from "./constants";

it("lists every widget in one group", () => {
  expect(Object.values(WIDGET_GROUPS).flat().sort()).toEqual(
    Object.keys(WIDGET_NAMES).sort(),
  );
});
