import { clamp } from "@/utils";
import type { ImageFill, PicturesEvery, Style } from "./types";

/** Seeded, so that an order doesn't have to be saved: the same text always gives the same numbers, from 0 to 1. */
function randomFrom(text: string) {
  let seed = 2166136261;
  for (const c of text)
    seed = Math.imul(seed ^ c.codePointAt(0)!, 16777619) >>> 0;
  return () => {
    // mulberry32
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

function shuffled(count: number, seed: string): number[] {
  const random = randomFrom(seed);
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** A round shows every picture once, in an order of its own. It never starts with the picture the round before ended with. */
function roundOrder(count: number, seed: string, round: number): number[] {
  // Two pictures can only take turns.
  if (count < 3) return shuffled(count, "");
  const order = shuffled(count, `${seed}.${round}`);
  const before = shuffled(count, `${seed}.${round - 1}`).at(-1);
  // Never moves the last one, which the next round looks at.
  if (order[0] === before) [order[0], order[1]] = [order[1], order[0]];
  return order;
}

/** Place in its round of the picture shown at a step, from 0. */
export const placeOf = (step: number, count: number) =>
  ((step % count) + count) % count;

/** Every picture, starting with the one to show at this step, then the ones that follow it in its round. `seed`: the card's id when the pictures are shuffled, "" to show them in the order they were added. */
export function picturesAt<T>(images: T[], step: number, seed: string): T[] {
  const count = images.length;
  if (!count) return [];
  const round = seed
    ? roundOrder(count, seed, Math.floor(step / count)).map((i) => images[i])
    : images;
  const at = placeOf(step, count);
  return [...round.slice(at), ...round.slice(0, at)];
}

/** Which step the pictures are at. `opened`: how many times the card was opened before. Hours and days are those of the computer's clock. */
export function stepOf(every: PicturesEvery, now: Date, opened: number) {
  if (every === "tab") return opened;
  const day =
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000;
  return every === "day" ? day : day * 24 + now.getHours();
}

/** Puts another picture in place `at`: the one that has waited longest. Only the first `shown` show; the others wait in line. */
export const swapAt = (images: string[], at: number, shown: number) => [
  ...images.slice(0, shown).with(at, images[shown]),
  ...images.slice(shown + 1),
  images[at],
];

/** Makes sure a picture is among the first `shown`: if it isn't, it changes places with the very first. */
export function bringIn(pictures: ImageFill[], image: string, shown: number) {
  const at = pictures.findIndex((p) => p.image === image);
  return at < shown
    ? pictures
    : pictures.with(0, pictures[at]).with(at, pictures[0]);
}

export interface Size {
  w: number;
  h: number;
}

/** Place of a picture in the grid, in cells. */
export interface Tile {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Mosaic {
  cols: number;
  rows: number;
  tiles: Tile[];
}

const MAX_CELLS = 24;

/** How many tiles are 2 × 2: the one in the first corner, then the one in the last. */
function bigTiles(cols: number, rows: number) {
  const cells = cols * rows;
  if (cells < 6 || cols < 2 || rows < 2) return 0;
  return (cells >= 15 && Math.abs(cols - rows) > 1) || cells >= 20 ? 2 : 1;
}

/** Fills a grid with tiles, of which `spare` take two cells besides the big ones. null if they don't fit. */
function fill(cols: number, rows: number, spare: number): Tile[] | null {
  const tiles: Tile[] = [];
  let left = spare;
  const taken = new Set<number>();
  const put = (x: number, y: number, w: number, h: number) => {
    for (let i = 0; i < w * h; i++)
      taken.add((y + Math.floor(i / w)) * cols + x + (i % w));
    tiles.push({ x, y, w, h });
  };
  const big = bigTiles(cols, rows);
  if (big > 0) put(0, 0, 2, 2);
  if (big > 1) put(cols - 2, rows - 2, 2, 2);
  for (let i = 0; i < cols * rows; i++) {
    if (taken.has(i)) continue;
    const x = i % cols;
    const y = Math.floor(i / cols);
    const wide = left > 0 && x + 1 < cols && !taken.has(i + 1);
    const tall = left > 0 && !wide && y + 1 < rows && !taken.has(i + cols);
    if (wide || tall) left--;
    put(x, y, wide ? 2 : 1, tall ? 2 : 1);
  }
  return left ? null : tiles;
}

/** The best grid for a card of this size, in px: no gaps, whatever the number of pictures, and as many of them as there is room for. */
export function mosaicOf(count: number, { w, h }: Size): Mosaic {
  /** Larger cards have more cells, and larger ones. */
  const side = 40 + Math.sqrt(w * h) / 7.5;
  const room = clamp((w * h) / side ** 2, 1, MAX_CELLS);
  let best: Mosaic = { cols: 1, rows: 1, tiles: [{ x: 0, y: 0, w: 1, h: 1 }] };
  let bestScore = Number.POSITIVE_INFINITY;
  for (let cols = 1; cols <= MAX_CELLS; cols++)
    for (let rows = 1; cols * rows <= MAX_CELLS; rows++)
      for (let spare = 0; spare <= 3; spare++) {
        const cells = cols * rows;
        const big = bigTiles(cols, rows);
        const shown = cells - 3 * big - spare;
        if (shown < 1 || shown > count) continue;
        // Cells of about the right size, not too narrow nor too flat. Few pictures all show: none is left out while there is room.
        const score =
          Math.abs(Math.log(cells / room)) +
          Math.abs(Math.log(w / cols / (h / rows) / 1.25)) +
          Math.max(0, Math.min(count, room / 2) - shown) / 2 +
          spare * 0.15 -
          (big > 1 ? 0.25 : 0);
        if (score >= bestScore) continue;
        const tiles = fill(cols, rows, spare);
        if (!tiles) continue;
        best = { cols, rows, tiles };
        bestScore = score;
      }
  return best;
}

/** Space between two tiles or two strips while the card's gap is automatic, px. */
export const GAP = 5;

type Gaps = Pick<Style, "gapX" | "gapY">;

/** Space between `count` pictures that share this length, px: `gap`, or `usual` while it is automatic. The pictures keep at least half of the length. */
export const gapBetween = (
  gap: number | null,
  count: number,
  length: number,
  usual = GAP,
) => Math.min(gap ?? usual, length / (2 * count));

/** In px. */
export interface Box extends Size {
  x: number;
  y: number;
}

/** Place of a tile in a card of this size. */
export function tileBox(
  { cols, rows }: Mosaic,
  tile: Tile,
  size: Size,
  { gapX, gapY }: Gaps,
): Box {
  const x = gapBetween(gapX, cols, size.w);
  const y = gapBetween(gapY, rows, size.h);
  const w = (size.w + x) / cols;
  const h = (size.h + y) / rows;
  return {
    x: tile.x * w,
    y: tile.y * h,
    w: tile.w * w - x,
    h: tile.h * h - y,
  };
}

/** A whole picture, as large as fits in the middle of a card. */
export function wholeBox(picture: Size, { w, h }: Size): Box {
  const k = Math.min(w / picture.w, h / picture.h);
  const [pw, ph] = [picture.w * k, picture.h * k];
  return { x: (w - pw) / 2, y: (h - ph) / 2, w: pw, h: ph };
}

/** What puts a picture shown whole right over its tile: scaled from its first corner, then moved, and cut on each side by `cut`, in px before scaling. */
export function ontoTile(
  whole: Box,
  tile: Box,
  { x, y, fit, scale: zoom }: Pick<ImageFill, "x" | "y" | "fit" | "scale">,
) {
  const ratios = [tile.w / whole.w, tile.h / whole.h];
  // Grown from its x, y point, as fillCss does; tiles aren't followed anyway.
  const k =
    fit === "tile" ? 1 : (fit === "fill" ? Math.max(100, zoom) : zoom) / 100;
  const scale = k * (fit === "fit" ? Math.min(...ratios) : Math.max(...ratios));
  const left = ((tile.w - whole.w * scale) * x) / 100;
  const top = ((tile.h - whole.h * scale) * y) / 100;
  const cut = [
    -top,
    whole.w * scale + left - tile.w,
    whole.h * scale + top - tile.h,
    -left,
  ].map((side) => Math.max(0, side / scale));
  return { x: tile.x + left - whole.x, y: tile.y + top - whole.y, scale, cut };
}

export type Point = [x: number, y: number];

/** Space between two panels while the card's gap is automatic, px. */
const PANEL_GAP = 6;

/** Cuts a card of this size, in px, into slanted panels like a page of manga: side by side on a wide card, stacked on a tall one, otherwise one over two. Never more than `count`. */
export function panelsOf(
  count: number,
  { w, h }: Size,
  { gapX, gapY }: Gaps,
): Point[][] {
  const most = Math.max(w, h) < 100 ? 1 : w * h < 25_000 ? 2 : 3;
  const panels = Math.min(count, most);
  if (panels < 2)
    return [
      [
        [0, 0],
        [w, 0],
        [w, h],
        [0, h],
      ],
    ];
  const ratio = w / h;
  if (panels === 3 && ratio > 0.9 && ratio < 1.5) return page(w, h, gapX, gapY);
  if (ratio >= 1) return strips(panels, w, h, gapX);
  // The same, lying on its side.
  return strips(panels, h, w, gapY, true).map((panel) =>
    panel.map(([x, y]): Point => [y, x]),
  );
}

/** Cuts from top to bottom. `fan`: each one slants the other way than the one before. */
function strips(
  panels: number,
  w: number,
  h: number,
  gap: number | null,
  fan = false,
): Point[][] {
  const half = gapBetween(gap, panels, w, PANEL_GAP) / 2;
  const lean = Math.min(w * (panels === 2 ? 0.2 : 0.14), h * 0.3) / 2;
  const cuts = Array.from({ length: panels - 1 }, (_, i) => {
    const middle = (w * (i + 1)) / panels;
    const by = fan && i % 2 ? -lean : lean;
    return { top: middle + by, bottom: middle - by };
  });
  return Array.from({ length: panels }, (_, i): Point[] => {
    const left = cuts[i - 1];
    const right = cuts[i];
    return [
      [left ? left.top + half : 0, 0],
      [right ? right.top - half : w, 0],
      [right ? right.bottom - half : w, h],
      [left ? left.bottom + half : 0, h],
    ];
  });
}

/** One panel over two. */
function page(
  w: number,
  h: number,
  gapX: number | null,
  gapY: number | null,
): Point[][] {
  const halfX = gapBetween(gapX, 2, w, PANEL_GAP) / 2;
  const halfY = gapBetween(gapY, 2, h, PANEL_GAP) / 2;
  const across = (x: number) => h * (0.6 - (0.13 * x) / w);
  const down = (y: number) => w * (0.62 - (0.18 * y) / h);
  const x = down(across(w / 2));
  return [
    [
      [0, 0],
      [w, 0],
      [w, across(w) - halfY],
      [0, across(0) - halfY],
    ],
    [
      [0, across(0) + halfY],
      [x - halfX, across(x) + halfY],
      [down(h) - halfX, h],
      [0, h],
    ],
    [
      [x + halfX, across(x) + halfY],
      [w, across(w) + halfY],
      [w, h],
      [down(h) + halfX, h],
    ],
  ];
}

/** How many pictures an accordion of this length shows, the open one included. */
export const stripsOf = (count: number, length: number) =>
  Math.min(count, clamp(Math.round(length / 58), 1, 10));

/** How much more room the open strip of an accordion takes than each of the others. */
export const OPEN_GROW = 7;

/** Length of the open strip, px. */
export const openLength = (strips: number, length: number, gap: number) =>
  ((length - gap * (strips - 1)) * OPEN_GROW) / (strips - 1 + OPEN_GROW);
