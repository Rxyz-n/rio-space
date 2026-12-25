import type { LedEffect, MarqueeDirection } from "@/model/types";

/** Columns of dots, left to right, each with its dots from the top: the color a dot lights, or "" when it is off. */
export type Dots = string[][];

/** Px between dots at a text size of 100%. */
const MAX_PITCH = 10;
/** Seconds a phrase takes to come in, and again to go out. */
const COME = { dissolve: 0.9, open: 0.6 };
/** Seconds in, for a board that stays still: the first phrase has come in, and stays at least a second. */
export const STILL = 1;
/** Seconds a phrase too long for the board waits before it runs, so its start can be read. */
const WAIT = 0.5;

/** The board: how many dots across and down, and px from one to the next. */
export interface Board {
  cols: number;
  rows: number;
  pitch: number;
}

/** What an LED board shows. round: for "scroll", every phrase and its separator. phrases: for the other effects, each alone, without blank columns at its ends. All of them as tall. speed: px a second. hold: seconds. */
export interface Show {
  effect: LedEffect;
  round: Dots;
  phrases: Dots[];
  speed: number;
  direction: MarqueeDirection;
  hold: number;
}

/** How many rows the words take. */
export const textRows = (show: Show) =>
  (show.effect === "scroll" ? show.round : show.phrases.flat())[0]?.length ?? 0;

/** The rows with a dot lit, from `top` to `bottom`; none when bottom is below top. */
export function litRows(dots: Dots) {
  let top = Number.POSITIVE_INFINITY;
  let bottom = -1;
  for (const column of dots)
    column.forEach((dot, row) => {
      if (!dot) return;
      top = Math.min(top, row);
      bottom = Math.max(bottom, row);
    });
  return bottom < 0 ? { top: 0, bottom: -1 } : { top, bottom };
}

/** Without blank columns at the ends, so a phrase can be centered. */
export function trimEnds(dots: Dots): Dots {
  const lit = (column: string[]) => column.some(Boolean);
  const from = dots.findIndex(lit);
  return from < 0 ? [] : dots.slice(from, dots.findLastIndex(lit) + 1);
}

/** The dots as big as they can be with a row or more to spare above and below the words, and no bigger than `size` % allows. */
export function boardOf(w: number, h: number, show: Show, size: number): Board {
  const pitch = Math.max(
    2,
    Math.floor(Math.min((MAX_PITCH * size) / 100, h / (textRows(show) + 2))),
  );
  return {
    cols: Math.max(0, Math.floor(w / pitch)),
    rows: Math.max(0, Math.floor(h / pitch)),
    pitch,
  };
}

/** Each phrase in turn: where it stands, how many columns it is too long by, and seconds it stays. */
const timeline = (show: Show, { cols, pitch }: Board) =>
  show.phrases.map((dots) => {
    const over = Math.max(0, dots.length - cols);
    return {
      dots,
      x: Math.max(0, Math.floor((cols - dots.length) / 2)),
      over,
      stay: show.hold + (over * pitch) / show.speed,
    };
  });

/** A dot's own number between 0 and 1, the same every time. */
function hash(col: number, row: number) {
  const s = Math.sin(col * 127.1 + row * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** What the board shows `t` seconds in: the words in the middle rows, moving one dot at a time. */
export function ledFrame(t: number, show: Show, board: Board): Dots {
  const { cols, rows, pitch } = board;
  const grid: Dots = Array.from({ length: cols }, () => Array(rows).fill(""));
  const height = textRows(show);
  if (!height) return grid;
  const top = Math.floor((rows - height) / 2);
  const put = (column: string[] | undefined, at: number) => {
    column?.forEach((dot, row) => {
      if (dot && top + row >= 0 && top + row < rows) grid[at][top + row] = dot;
    });
  };

  if (show.effect === "scroll") {
    const { round } = show;
    const step = Math.floor((t * show.speed) / pitch);
    const by = show.direction === "left" ? step : -step;
    for (let c = 0; c < cols; c++)
      put(round[(((c + by) % round.length) + round.length) % round.length], c);
    return grid;
  }

  // Which phrase, which part of its turn, how far through that part.
  const come = COME[show.effect];
  const turns = timeline(show, board);
  const total = turns.reduce((sum, p) => sum + 2 * come + p.stay, 0);
  let at = t % total;
  const p =
    turns.find((each) => {
      if (at < 2 * come + each.stay) return true;
      at -= 2 * come + each.stay;
      return false;
    }) ?? turns[0];
  const coming = at < come;
  const going = at >= come + p.stay;
  // A long phrase runs while it stays, then goes out from where it stopped.
  const run = going
    ? p.over
    : Math.min(
        p.over,
        Math.max(0, Math.floor(((at - come - WAIT) * show.speed) / pitch)),
      );
  for (let c = 0; c < cols; c++) put(p.dots[c - p.x + run], c);
  if (!coming && !going) return grid;

  // How much of the phrase shows: coming in, more and more; going out, less and less.
  const shown = coming ? at / come : 1 - (at - come - p.stay) / come;
  for (let c = 0; c < cols; c++)
    for (let r = 0; r < rows; r++) {
      const off =
        show.effect === "dissolve"
          ? hash(c, r) >= shown
          : Math.abs(c + 0.5 - cols / 2) > (shown * cols) / 2;
      if (off) grid[c][r] = "";
    }
  return grid;
}

/** Whether two frames light the same dots in the same colors. */
export const sameFrame = (a: Dots, b: Dots) =>
  a.length === b.length &&
  a.every((column, c) => column.join() === b[c].join());
