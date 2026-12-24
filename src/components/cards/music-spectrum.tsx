import { useLayoutEffect, useRef } from "preact/hooks";

import { barsOf, spectrumOf } from "@/model/music";
import { soundNow } from "@/services/music";
import { clsx } from "@/utils";

/** Height of a bar without any sound, from 0 to 1. */
const LEAST = 0.03;
/** Height of the loudest part of the song while it is paused. */
const PAUSED = 0.7;
/** How long bars take to come down, ms. */
const FALL = 95;

interface Props {
  wave: number[];
  on: boolean;
  count: number;
  /** Of the tallest bar, px. Less where the card has no room for it. */
  height: number;
}

/** Bars that move with the sound, low notes on the left. Paused, they are the wave of the song, faded. */
export function Spectrum({ wave, on, count, height }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  /** Kept while the music starts and stops, for the bars to go on from there. */
  const heights = useRef<number[]>([]);
  useLayoutEffect(() => {
    const bars = [...ref.current!.children] as HTMLElement[];
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const live = on && !still;
    const rest = barsOf(wave, count).map((n) => (n / 100) * PAUSED);
    if (still || heights.current.length !== count)
      heights.current = live ? Array(count).fill(0) : rest;
    const now = heights.current;
    /** The tallest bar of late: quiet songs fill the card as much as loud ones. */
    let peak = 0.3;
    let last = performance.now();
    let frame = 0;
    const tick = (time: number) => {
      const passed = Math.max(0, time - last);
      last = time;
      let goals = rest;
      if (live) {
        const { notes, step } = soundNow();
        const loud = spectrumOf(notes, step, count);
        peak = Math.max(0.3, peak * Math.exp(-passed / 16000), ...loud);
        goals = loud.map((n) => n / peak);
      }
      let moving = live;
      bars.forEach((bar, i) => {
        const away = goals[i] - now[i];
        if (Math.abs(away) < 0.004) now[i] = goals[i];
        else {
          moving = true;
          // Up at once, down slowly.
          now[i] =
            live && away > 0
              ? goals[i]
              : now[i] + away * (1 - Math.exp(-passed / FALL));
        }
        bar.style.transform = `scaleY(${Math.max(LEAST, now[i])})`;
      });
      if (moving) frame = requestAnimationFrame(tick);
    };
    tick(last);
    return () => cancelAnimationFrame(frame);
  }, [wave, on, count]);
  return (
    <div
      ref={ref}
      class="pointer-events-none flex min-h-0 w-full gap-[3px]"
      style={{ height: `${height}px` }}
      aria-hidden="true"
    >
      {Array.from({ length: count }, (_, i) => (
        <i
          key={i}
          class={clsx(
            "h-full flex-1 origin-bottom transition-colors duration-300 motion-reduce:transition-none",
            on ? "bg-(--card-accent)" : "bg-(--card-accent)/(--soft)",
          )}
        />
      ))}
    </div>
  );
}
