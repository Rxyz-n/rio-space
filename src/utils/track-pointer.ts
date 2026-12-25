import type { TargetedPointerEvent } from "preact";

/** Calls `onMove` for every pointer move until the pointer pressed on the element is released. */
export function trackPointer(
  e: TargetedPointerEvent<HTMLElement>,
  onMove: (ev: PointerEvent) => void,
) {
  const el = e.currentTarget;
  el.setPointerCapture(e.pointerId);
  el.addEventListener("pointermove", onMove);
  el.addEventListener(
    "lostpointercapture",
    () => el.removeEventListener("pointermove", onMove),
    { once: true },
  );
}
