import type { TargetedPointerEvent } from "preact";
import { useRef } from "preact/hooks";

import { trackPointer } from "@/utils/track-pointer";

/** For the part of a field that is dragged sideways: changes the number by 1 per px. `onChange` only gets new numbers. */
export function useScrub(
  value: number,
  toRange: (n: number) => number,
  onChange: (n: number) => void,
) {
  // The drag goes on over several renders, and what was being typed is applied as it starts.
  const latest = useRef({ value, onChange });
  latest.current = { value, onChange };
  return (e: TargetedPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
    let start: number | undefined;
    let last = 0;
    trackPointer(e, (ev) => {
      start ??= last = latest.current.value;
      const next = toRange(start + ev.clientX - e.clientX);
      if (next === last) return;
      last = next;
      latest.current.onChange(next);
    });
  };
}
