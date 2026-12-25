import type { Run } from "@/components/widgets/focus/model";
import { FIRST_RUN } from "@/components/widgets/focus/model";
import { loadUi, onUiChange, saveUi } from "./platform";

// Where each card's timer is. Not part of the layout, so undo doesn't touch it.

const keyOf = (id: string) => `focus.${id}`;

/** Where a card's timer was when it was last started, paused, skipped or reset. */
export const loadRun = (id: string) => loadUi(keyOf(id), FIRST_RUN);

const listeners = new Set<(id: string) => void>();

/** Calls `fn` when the timer is started, paused, skipped or reset, in any tab. Returns a function to stop. */
export function onRunChange(id: string, fn: (run: Run) => void) {
  const listen = (changed: string) => changed === id && fn(loadRun(id));
  listeners.add(listen);
  const stop = onUiChange(keyOf(id), () => listen(id));
  return () => {
    listeners.delete(listen);
    stop();
  };
}

export function saveRun(id: string, run: Run) {
  saveUi(keyOf(id), run);
  for (const fn of listeners) fn(id);
}

/** Back to the start of the first round, waiting to be started. */
export const resetRun = (id: string) => saveRun(id, FIRST_RUN);
