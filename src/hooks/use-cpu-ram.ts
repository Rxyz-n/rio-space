import { useEffect, useState } from "preact/hooks";

import type { Reading, Sample } from "@/components/widgets/cpu-ram/model";
import {
  addSample,
  cpuUsage,
  PERIOD,
  ramUsage,
} from "@/components/widgets/cpu-ram/model";
import { readSystem } from "@/services/platform";

/** Processor usage needs two readings; the second comes sooner, to show a number right away. */
const FIRST_PERIOD = 500;

interface State {
  /** null until the first reading, or when the browser doesn't offer it. */
  reading: Reading | null;
  samples: Sample[];
  /** Percent of each thread of the processor; empty until the second reading. */
  threads: number[];
}

/** Processor and memory usage of the computer, measured only while the tab is visible. */
export function useCpuRam() {
  const [state, setState] = useState<State>({
    reading: null,
    samples: [],
    threads: [],
  });
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    /** Changes on every start and stop, so a reading that was under way is dropped. */
    let run = 0;

    const measure = async (id: number, last: Reading | null) => {
      let reading: Reading | null;
      try {
        reading = await readSystem();
      } catch {
        // Chrome couldn't tell this time: the next reading may work.
        if (id === run) timer = setTimeout(() => measure(id, last), PERIOD);
        return;
      }
      if (!reading || id !== run) return;
      // Threads that came or went can't be compared: starts over.
      const from =
        last?.threads.length === reading.threads.length ? last : null;
      const cpu = from && cpuUsage(from, reading);
      setState(({ samples, threads }) => ({
        reading,
        threads: from
          ? reading.threads.map((to, i) => cpuUsage(from.threads[i], to) ?? 0)
          : threads,
        samples:
          cpu === null
            ? samples
            : addSample(samples, {
                at: Date.now(),
                cpu,
                ram: ramUsage(reading),
              }),
      }));
      timer = setTimeout(
        () => measure(id, reading),
        from ? PERIOD : FIRST_PERIOD,
      );
    };
    const restart = () => {
      clearTimeout(timer);
      run++;
      if (!document.hidden) measure(run, null);
    };

    restart();
    document.addEventListener("visibilitychange", restart);
    return () => {
      clearTimeout(timer);
      run++;
      document.removeEventListener("visibilitychange", restart);
    };
  }, []);
  return state;
}
