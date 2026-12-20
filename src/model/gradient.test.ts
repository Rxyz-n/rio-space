import { expect, it } from "vitest";

import { addStop, loopStops } from "./gradient";

const stop = (color: string, at: number, opacity = 100) => ({
  color,
  at,
  opacity,
});

it("adds a stop in the widest gap, whatever the order of the list", () => {
  const stops = [stop("#ffffff", 100), stop("#000000", 0), stop("#204060", 20)];
  expect(addStop(stops)).toEqual([...stops, stop("#90a0b0", 60)]);
});

it("blends opacity, and a transparent stop doesn't tint the color", () => {
  const added = (a: number, b: number) =>
    addStop([stop("#000000", 0, a), stop("#ffffff", 100, b)]).at(-1);
  expect(added(100, 0)).toEqual(stop("#000000", 50, 50));
  expect(added(0, 0)).toEqual(stop("#808080", 50, 0));
});

it("closes a loop of colors with the first one, by position", () => {
  expect(loopStops([stop("#0000ff", 100), stop("#ff0000", 0)])).toEqual([
    stop("#ff0000", 0),
    stop("#0000ff", 50),
    stop("#ff0000", 100),
  ]);
});
