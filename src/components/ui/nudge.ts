import type { TargetedKeyboardEvent, TargetedPointerEvent } from "preact";

import { trackPointer } from "./track-pointer";

/** Up and Down step a number by 1, with Shift by 10. Writes the new number in the input and returns it; null for any other key. */
export function arrowStep(
  e: TargetedKeyboardEvent<HTMLInputElement>,
  from: number,
  toRange: (n: number) => number,
) {
  const dir = { ArrowUp: 1, ArrowDown: -1 }[e.key];
  if (!dir) return null;
  e.preventDefault();
  const next = toRange(from + dir * (e.shiftKey ? 10 : 1));
  e.currentTarget.value = String(next);
  return next;
}

/** Dragging sideways changes a number by 1 per px from `start`; `onChange` only gets new numbers. */
export function scrub(
  e: TargetedPointerEvent<HTMLElement>,
  start: number,
  toRange: (n: number) => number,
  onChange: (n: number) => void,
) {
  if (e.button !== 0) return;
  e.preventDefault();
  let last = start;
  trackPointer(e, (ev) => {
    const next = toRange(start + ev.clientX - e.clientX);
    if (next === last) return;
    last = next;
    onChange(next);
  });
}
