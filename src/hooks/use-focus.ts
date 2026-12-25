import { useEffect, useState } from "preact/hooks";

import type { Run } from "@/components/widgets/focus/model";
import {
  current,
  pause,
  progressOf,
  skip,
  start,
} from "@/components/widgets/focus/model";
import type { CardData } from "@/model/types";
import { loadRun, onRunChange, saveRun } from "@/services/focus";

/** A card's focus timer, the same in every tab. */
export function useFocus(id: string, settings: CardData["focus"]) {
  const [saved, setSaved] = useState(() => loadRun(id));
  const [now, setNow] = useState(Date.now);
  const run = current(saved, settings, now);
  const { end } = run;

  const show = (next: Run) => {
    setSaved(next);
    setNow(Date.now());
  };
  useEffect(() => onRunChange(id, show), [id]);
  useEffect(() => {
    if (!end) return;
    let timer: ReturnType<typeof setTimeout>;
    const wait = () => {
      // Each time a full second is left, so that none is skipped or shown twice.
      timer = setTimeout(tick, (end - Date.now()) % 1000 || 1000);
    };
    const tick = () => {
      setNow(Date.now());
      wait();
    };
    wait();
    return () => clearTimeout(timer);
  }, [end]);

  const change = (next: (run: Run, at: number) => Run) => {
    const at = Date.now();
    saveRun(id, next(current(saved, settings, at), at));
  };
  return {
    step: run.step,
    running: end > 0,
    started: run.length > 0,
    end,
    ...progressOf(run, settings, now),
    toggle: () =>
      change((r, at) => (r.end ? pause(r, at) : start(r, settings, at))),
    skip: () => change((r, at) => skip(r, settings, at)),
  };
}
