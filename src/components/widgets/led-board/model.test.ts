import { expect, it } from "vitest";

import type { Board, Dots, Show } from "./model";
import { boardOf, ledFrame, litRows, sameFrame, trimEnds } from "./model";

// One row of words: a letter per column, "" for a blank one.
const line = (text: string): Dots => [...text].map((c) => [c === " " ? "" : c]);
// The middle row of a frame, as text.
const read = (frame: Dots, row: number) =>
  frame.map((column) => column[row] || ".").join("");

const board: Board = { cols: 6, rows: 3, pitch: 10 };
const show = (patch: Partial<Show>): Show => ({
  effect: "scroll",
  round: line("AB CD "),
  phrases: [line("AB"), line("CDE")],
  speed: 10,
  direction: "left",
  hold: 2,
  ...patch,
});

it("litRows, trimEnds: where the dots are lit", () => {
  expect(
    litRows([
      ["", "a", ""],
      ["", "", "b"],
    ]),
  ).toEqual({ top: 1, bottom: 2 });
  expect(litRows([["", ""]])).toEqual({ top: 0, bottom: -1 });
  expect(trimEnds(line("  AB C "))).toEqual(line("AB C"));
  expect(trimEnds(line("   "))).toEqual([]);
});

it("boardOf: dots as big as fit with a row to spare, up to the text size", () => {
  // Words 8 rows tall: 100 / (8 + 2) = 10, the most at 100%.
  const words = show({ round: [Array(8).fill("")] });
  expect(boardOf(400, 100, words, 100)).toEqual({
    cols: 40,
    rows: 10,
    pitch: 10,
  });
  expect(boardOf(400, 100, words, 50)).toEqual({
    cols: 80,
    rows: 20,
    pitch: 5,
  });
  // Short cards: smaller dots, never under 2 px.
  expect(boardOf(400, 60, words, 100).pitch).toBe(6);
  expect(boardOf(400, 10, words, 100).pitch).toBe(2);
});

it("scroll: moves a dot at a time, round and round, either way", () => {
  // The words sit in the middle row of three.
  expect(read(ledFrame(0, show({}), board), 1)).toBe("AB.CD.");
  expect(read(ledFrame(0, show({}), board), 0)).toBe("......");
  // 10 px a second, a dot each 10 px.
  expect(read(ledFrame(0.99, show({}), board), 1)).toBe("AB.CD.");
  expect(read(ledFrame(1, show({}), board), 1)).toBe("B.CD.A");
  expect(read(ledFrame(1, show({ direction: "right" }), board), 1)).toBe(
    ".AB.CD",
  );
});

it("dissolve: a phrase at a time, in the middle, lit up and out at random", () => {
  const s = show({ effect: "dissolve" });
  // Before it comes in, nothing; then all of it while it stays.
  expect(read(ledFrame(0, s, board), 1)).toBe("......");
  expect(read(ledFrame(1, s, board), 1)).toBe("..AB..");
  expect(read(ledFrame(2.8, s, board), 1)).toBe("..AB..");
  // Coming in, out of the dots it will light, some are lit.
  const halfway = read(ledFrame(0.45, s, board), 1);
  expect(halfway).toMatch(/^\.\.[A.][B.]\.\.$/);
  // 0.9 in, 2 still, 0.9 out: then the next phrase.
  expect(read(ledFrame(3.8 + 1, s, board), 1)).toBe(".CDE..");
  // Then the first again.
  expect(read(ledFrame(2 * 3.8 + 1, s, board), 1)).toBe("..AB..");
});

it("open: shows from the middle out, and closes to the middle", () => {
  const s = show({ effect: "open", phrases: [line("ABCDEF")] });
  expect(read(ledFrame(0.3, s, board), 1)).toBe(".BCDE.");
  expect(read(ledFrame(1, s, board), 1)).toBe("ABCDEF");
  expect(read(ledFrame(0.6 + 2 + 0.3, s, board), 1)).toBe(".BCDE.");
});

it("a phrase longer than the board runs while it stays, then goes from there", () => {
  const s = show({ effect: "open", phrases: [line("ABCDEFGH")] });
  // Two columns too many: it stays 2 s more, waits 0.5 s, runs a dot a second.
  expect(read(ledFrame(0.6 + 0.4, s, board), 1)).toBe("ABCDEF");
  expect(read(ledFrame(0.6 + 1.5, s, board), 1)).toBe("BCDEFG");
  expect(read(ledFrame(0.6 + 3.9, s, board), 1)).toBe("CDEFGH");
  expect(read(ledFrame(0.6 + 4 + 0.3, s, board), 1)).toBe(".DEFG.");
});

it("shows nothing without words", () => {
  const frame = ledFrame(1, show({ round: [], phrases: [] }), board);
  expect(sameFrame(frame, ledFrame(0, show({ round: [] }), board))).toBe(true);
  expect(frame.flat().every((dot) => !dot)).toBe(true);
});
