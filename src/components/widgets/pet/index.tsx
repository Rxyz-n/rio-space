import type { RefObject } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";

import type { Card, Rect } from "@/model/types";
import type { PetMap } from "./model";
import { petMap } from "./model";
import {
  BED_BACK,
  BED_FRONT,
  BELOW,
  FRAMES,
  H,
  HEART,
  W,
  ZED,
} from "./pet-frames";
import type { PetElements, PetScene } from "./pet-life";
import { startPet } from "./pet-life";

/** Size of a pixel of the drawings, px, before it is rounded to pixels of the screen. */
const CELL = 3;

/** Colors of its own, the same on every page. The letters are those of pet-frames.ts. */
const CAT_COLORS = {
  "--o": "#4a2b45",
  "--b": "#fff7f9",
  "--s": "#e2d6dc",
  "--a": "#e2457e",
  "--p": "#f1a2be",
  "--e": "#4a2b45",
  "--k": "#4a2b45",
  "--u": "#e2457e",
  "--v": "#f6bed2",
};

/** A drawing as one path a color. frames: side by side, all of one size. */
function trace(frames: string[][]) {
  const [w, h] = [frames[0][0].length, frames[0].length];
  const paths: Record<string, string> = {};
  frames.forEach((rows, f) => {
    rows.forEach((row, y) => {
      for (const { 0: run, index } of row.matchAll(/([a-z])\1*/g))
        paths[run[0]] =
          `${paths[run[0]] ?? ""}M${f * w + index} ${y}h${run.length}v1h-${run.length}z`;
    });
  });
  return { w: w * frames.length, h, paths: Object.entries(paths) };
}
const ART = {
  back: trace([BED_BACK]),
  front: trace([BED_FRONT]),
  heart: trace([HEART]),
  zed: trace([ZED]),
};
/** Made once a page has a cat. */
let strip: ReturnType<typeof trace> | undefined;

/** Drawings hang from a point: the cat's is where its feet stand. */
const POINT = "absolute top-0 left-0 size-0 origin-top-left";

interface DrawingProps {
  art: ReturnType<typeof trace>;
  dots: number;
  class?: string;
  style?: Record<string, string | number>;
  svgRef?: (el: SVGSVGElement | null) => void;
  pathsRef?: (el: SVGGElement | null) => void;
}

/** `dots`: pixels of the screen in one of the drawing. */
const Drawing = ({ art, dots, svgRef, pathsRef, ...rest }: DrawingProps) => (
  <svg
    ref={svgRef}
    aria-hidden="true"
    width={art.w * dots}
    height={art.h * dots}
    viewBox={`0 0 ${art.w} ${art.h}`}
    shape-rendering="crispEdges"
    {...rest}
  >
    <g ref={pathsRef}>
      {art.paths.map(([color, d]) => (
        <path key={color} d={d} fill={`var(--${color})`} />
      ))}
    </g>
  </svg>
);

interface Props {
  /** Of the card with the bed. */
  id: string;
  /** Every card as it is shown: where, and in which colors. */
  cards: Card[];
  scroller: RefObject<HTMLElement | null>;
  z: number;
  editing: boolean;
  hasCat: boolean;
}

/** The part of the page in sight, after each scroll; null until it is measured, before anything is drawn. */
function useView(scroller: RefObject<HTMLElement | null>) {
  const [view, setView] = useState<Rect | null>(null);
  useLayoutEffect(() => {
    const el = scroller.current!;
    const look = () =>
      setView({
        x: el.scrollLeft,
        y: el.scrollTop,
        w: el.clientWidth,
        h: el.clientHeight,
      });
    look();
    // Also when a scrollbar comes or goes.
    const observer = new ResizeObserver(look);
    observer.observe(el);
    el.addEventListener("scrollend", look);
    return () => {
      observer.disconnect();
      el.removeEventListener("scrollend", look);
    };
  }, []);
  return view;
}

/** A cat's bed, and the cat: it leaves its card and walks over the page. */
export function Pet({ id, cards, scroller, z, editing, hasCat }: Props) {
  const view = useView(scroller);
  if (!view) return null;
  const at = cards.findIndex((c) => c.id === id);
  const card = cards[at];
  // Drawings are laid out in pixels of the screen, then scaled down: a layout rounds fractions of a px its own way, which would blur them.
  const dense = devicePixelRatio;
  const dots = Math.max(1, Math.round(CELL * dense));
  const map = petMap(cards, card, view, dots / dense);
  const { x, ledge } = map.bed;
  const snap = (n: number) => Math.round(n * dense) / dense;
  /** One half of the bed, `up` rows from the ground: over its card and under the next one, as if inside it. */
  const half = (art: typeof ART.back, up: number) => {
    const left = snap(x - (art.w * dots) / dense / 2);
    const top = snap(ledge.y - ((art.h + up) * dots) / dense);
    return (
      <div
        // On a layer of its own: sharing one with what else is over the moving cat, it blurs at 125% and 175%.
        class={`${POINT} will-change-transform`}
        style={{
          zIndex: "var(--bed-z)",
          opacity: card.style.opacity / 100,
          transform: `translate(${left}px, ${top}px) scale(${1 / dense})`,
        }}
      >
        <Drawing art={art} dots={dots} />
      </div>
    );
  };
  return (
    <div
      // No box of its own: the bed and the cat are each among the cards.
      class="pointer-events-none contents"
      style={{
        "--bed-z": at + 1,
        "--cat-z": z,
        "--k": card.style.text.color,
        "--u": card.style.text.accent,
        "--v": "color-mix(in srgb, var(--u) var(--press), var(--page-card))",
      }}
    >
      {half(ART.back, 4)}
      {hasCat && (
        <Cat
          id={id}
          scene={{ map, scroller: scroller.current!, dots, dense, editing }}
        />
      )}
      {half(ART.front, 0)}
    </div>
  );
}

const keyOf = (map: PetMap) => JSON.stringify(map);

function Cat({ id, scene }: { id: string; scene: PetScene }) {
  const el = useRef({} as PetElements).current;
  const hold =
    <K extends keyof PetElements>(key: K) =>
    (e: PetElements[K] | null) => {
      if (e) el[key] = e;
    };
  const life = useRef<ReturnType<typeof startPet> | null>(null);
  const { dots, dense, editing, map } = scene;
  strip ??= trace(Object.values(FRAMES));
  useLayoutEffect(() => {
    const pet = startPet(id, el, scene);
    life.current = pet;
    return pet.stop;
  }, [id]);
  const first = useRef(true);
  useLayoutEffect(() => {
    if (!first.current) life.current?.update(scene);
    first.current = false;
  }, [keyOf(map), dots, dense, editing]);
  const toScreen = { transform: `scale(${1 / dense})` };
  return (
    <div
      ref={hold("cat")}
      class={`${POINT} transition-opacity duration-150`}
      style={CAT_COLORS}
    >
      <div ref={hold("lift")} class={POINT}>
        <div ref={hold("sway")} class={POINT}>
          <div class={POINT} style={toScreen}>
            {/* Shows one frame of them all. */}
            <div
              class="absolute overflow-hidden"
              style={{
                width: `${W * dots}px`,
                height: `${(H + BELOW) * dots}px`,
                left: `${(-W / 2) * dots}px`,
                bottom: `${-BELOW * dots}px`,
              }}
            >
              {/* biome-ignore lint/a11y: a cat to play with, nothing to do or to read */}
              <div onClick={() => life.current?.click()}>
                <Drawing
                  art={strip}
                  dots={dots}
                  svgRef={hold("strip")}
                  pathsRef={hold("flip")}
                  class={
                    editing
                      ? ""
                      : "motion-safe:[&_path]:pointer-events-auto motion-safe:[&_path]:cursor-pointer"
                  }
                />
              </div>
            </div>
          </div>
          <div class={POINT} style={toScreen}>
            <Drawing
              art={ART.heart}
              dots={dots}
              svgRef={hold("heart")}
              class="absolute opacity-0"
              style={{
                left: `${Math.round(-3.5 * dots)}px`,
                bottom: `${22 * dots}px`,
              }}
            />
            {/* In the color of the bed's outline. */}
            <Drawing
              art={ART.zed}
              dots={dots}
              svgRef={hold("zed")}
              class="absolute opacity-0"
              style={{
                left: `${-2 * dots}px`,
                bottom: `${13 * dots}px`,
                "--k": "var(--page-text)",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
