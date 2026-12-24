import { useEffect, useRef } from "preact/hooks";

import { useSize } from "@/hooks/use-size";
import { shownPhrases } from "@/model/constants";
import type { Board, Dots, Show } from "@/model/led";
import {
  boardOf,
  ledFrame,
  litRows,
  STILL,
  sameFrame,
  trimEnds,
} from "@/model/led";
import type { CardData, CardOf, Style } from "@/model/types";
import { clsx } from "@/utils";
import { secondaryOf, withAlpha } from "@/utils/color";
import { SOFT } from "@/utils/style";

/** A pixel font, drawn at its own size so that one of its pixels is one dot: see styles/fonts.css. */
const FONT = '"Fusion Pixel 10px"';
const FONT_PX = 10;
/** The font is drawn this many times bigger and read at the middle of each dot, so outlines a little off the pixel grid still come out whole. */
const K = 4;
/** Rows a run is drawn in, and the baseline among them: room for marks above and tails below. */
const HEIGHT = 24;
const BASELINE = 18;

interface Run {
  text: string;
  color: string;
}

/** Text as columns of dots, HEIGHT rows tall, lit in its color. */
function runDots(g: CanvasRenderingContext2D, { text, color }: Run): Dots {
  const font = `${FONT_PX * K}px ${FONT}`;
  g.font = font;
  const cols = Math.round(g.measureText(text).width / K);
  if (!cols) return [];
  g.canvas.width = cols * K;
  g.canvas.height = HEIGHT * K;
  // Sizing the canvas resets it.
  g.font = font;
  g.fillText(text, 0, BASELINE * K);
  const alpha = g.getImageData(0, 0, cols * K, HEIGHT * K).data;
  const at = (c: number, r: number) =>
    ((r * K + K / 2) * cols * K + c * K + K / 2) * 4 + 3;
  return Array.from({ length: cols }, (_, c) =>
    Array.from({ length: HEIGHT }, (_, r) =>
      alpha[at(c, r)] >= 128 ? color : "",
    ),
  );
}

/** What the board shows, cut to the rows its words light: the board fits the words it has. */
function showOf(data: CardData["led-board"], text: Style["text"]): Show {
  const g = document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true })!;
  const phrases = shownPhrases(data.phrases).map((p) =>
    runDots(g, { text: p.text.trim(), color: p.color || text.color }),
  );
  // Without a separator, its room alone keeps the phrases apart.
  const separator = runDots(g, {
    text: ` ${data.separator} `,
    color: secondaryOf(text.secondary, text.color),
  });
  const round = phrases.flatMap((p) => [...p, ...separator]);
  const scroll = data.effect === "scroll";
  const { top, bottom } = litRows(scroll ? round : phrases.flat());
  const cut = (dots: Dots) => dots.map((c) => c.slice(top, bottom + 1));
  return {
    ...data,
    round: scroll ? cut(round) : [],
    phrases: scroll ? [] : phrases.map((p) => trimEnds(cut(p))),
  };
}

/** Dots close enough to read as strokes, spread a little to fill `w` × `h` px; lit ones glow in their color. `g` is scaled by `ratio`, which its blur isn't. off: the color of dots that are off. */
function drawDots(
  g: CanvasRenderingContext2D,
  grid: Dots,
  { cols, rows, pitch }: Board,
  w: number,
  h: number,
  off: string,
  ratio: number,
) {
  // Less than a dot over the pitch, so they stay all but square.
  const across = w / cols;
  const down = h / rows;
  g.clearRect(0, 0, w, h);
  const lit = new Map<string, [number, number][]>();
  const dot = (x: number, y: number) =>
    g.rect(x + across * 0.1, y + down * 0.1, across * 0.8, down * 0.8);
  g.beginPath();
  grid.forEach((column, c) => {
    column.forEach((color, r) => {
      const at: [number, number] = [c * across, r * down];
      if (!color) dot(...at);
      else if (lit.has(color)) lit.get(color)!.push(at);
      else lit.set(color, [at]);
    });
  });
  g.fillStyle = off;
  g.fill();
  g.shadowBlur = pitch * 1.6 * ratio;
  for (const [color, dots] of lit) {
    g.beginPath();
    for (const at of dots) dot(...at);
    g.fillStyle = color;
    g.shadowColor = color;
    g.fill();
  }
  g.shadowBlur = 0;
}

interface Props {
  card: CardOf<"led-board">;
}

/** Words in dots of light over the whole board, a dot at a time. Dots that are off show faintly, as on a real board. */
export function LedBoard({ card }: Props) {
  const { data } = card;
  const { text } = card.style;
  const box = useSize();
  const canvas = useRef<HTMLCanvasElement>(null);
  const { w = 0, h = 0 } = box.size ?? {};
  // Only what changes the dots, as the effect reads data and text through it: the card's style is a new object each time the board is drawn.
  const key = JSON.stringify([data, text.color, text.secondary, text.size]);
  useEffect(() => {
    if (!w || !h) return;
    let frame = 0;
    let stopped = false;
    // A board drawn before its font loads would be in another one.
    document.fonts
      .load(`${FONT_PX}px ${FONT}`)
      .catch(() => null)
      .then(() => {
        if (stopped) return;
        const show = showOf(data, text);
        const board = boardOf(w, h, show, text.size);
        const cv = canvas.current!;
        const ratio = devicePixelRatio;
        cv.width = w * ratio;
        cv.height = h * ratio;
        const g = cv.getContext("2d")!;
        g.scale(ratio, ratio);
        const off = withAlpha(text.color, SOFT);
        const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const start = performance.now();
        let shown: Dots = [];
        const tick = (now: number) => {
          const t = still ? STILL : (now - start) / 1000;
          const next = ledFrame(t, show, board);
          if (!sameFrame(next, shown))
            drawDots(g, next, board, w, h, off, ratio);
          shown = next;
          if (!still) frame = requestAnimationFrame(tick);
        };
        tick(start);
      });
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
    };
  }, [w, h, key]);
  return (
    <div
      ref={box.ref}
      class={clsx(
        "absolute inset-0",
        !data.phrases.some((p) => p.text.trim()) && "opacity-50",
      )}
    >
      <canvas ref={canvas} class="absolute inset-0 size-full" />
    </div>
  );
}
