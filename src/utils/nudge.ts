import type { TargetedKeyboardEvent } from "preact";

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
