import type { TargetedPointerEvent } from "preact";

import { trackPointer } from "@/components/ui/track-pointer";
import type { Stop } from "@/model/types";
import { clamp, clsx } from "@/utils";
import { stopsCss } from "@/utils/style";

/** Shows through where the gradient is transparent. */
const CHECKER =
  "repeating-conic-gradient(var(--color-dim) 0 25%, var(--color-line) 0 50%) 0 0 / 12px 12px";

interface Props {
  stops: Stop[];
  selected: number;
  onSelect: (index: number) => void;
  onMove: (index: number, at: number) => void;
}

/** Preview of a gradient, always left to right, with one draggable dot per stop. */
export function GradientBar({ stops, selected, onSelect, onMove }: Props) {
  const start = (e: TargetedPointerEvent<HTMLElement>, i: number) => {
    if (e.button !== 0) return;
    // Focusing first applies whatever was being typed to the stop it was typed for.
    e.currentTarget.focus();
    onSelect(i);
    const { width } = e.currentTarget.parentElement!.getBoundingClientRect();
    const from = stops[i].at;
    let last = from;
    trackPointer(e, (ev) => {
      const moved = ((ev.clientX - e.clientX) / width) * 100;
      const at = clamp(Math.round(from + moved), 0, 100);
      if (at === last) return;
      last = at;
      onMove(i, at);
    });
  };
  return (
    <div
      class="col-span-2 h-7 px-2.5"
      style={{
        background: `linear-gradient(90deg, ${stopsCss(stops)}), ${CHECKER}`,
      }}
    >
      <div class="relative h-full">
        {stops.map((s, i) => (
          <button
            key={i}
            type="button"
            class={clsx(
              "absolute top-1/2 size-4 -translate-1/2 cursor-ew-resize touch-none rounded-full border-2 border-ink p-0 outline-offset-1 after:absolute after:-inset-1.5 hover:scale-110 active:scale-95 focus-ring",
              i === selected
                ? "z-1 shadow-[0_0_0_2px_var(--color-accent)]"
                : "shadow-[0_0_0_1px_var(--color-shade)]",
            )}
            style={{ left: `${s.at}%`, background: s.color }}
            title={`Select color ${i + 1} (${Math.round(s.at)}%)`}
            aria-label={`Select color ${i + 1}`}
            aria-pressed={i === selected}
            onPointerDown={(e) => start(e, i)}
            onClick={() => onSelect(i)}
          />
        ))}
      </div>
    </div>
  );
}
