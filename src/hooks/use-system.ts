import { useEffect, useState } from "preact/hooks";

import type { Reading, Sample } from "@/model/system";
import { addSample, cpuUsage, ramUsage } from "@/model/system";
import { readSystem } from "@/services/platform";

const PERIOD = 2000;
/** Processor usage needs two readings; the second comes sooner, to show a number right away. */
const FIRST_PERIOD = 500;

interface State {
  /** null until the first reading, or when the browser doesn't offer it. */
  reading: Reading | null;
  samples: Sample[];
}

/** Processor and memory usage of the computer, measured only while the tab is visible. */
export function useSystem() {
  const [state, setState] = useState<State>({ reading: null, samples: [] });
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    /** Changes on every start and stop, so a reading that was under way is dropped. */
    let run = 0;

    const measure = async (id: number, last: Reading | null) => {
      const reading = await readSystem();
      if (!reading || id !== run) return;
      const cpu = last && cpuUsage(last, reading);
      setState(({ samples }) => ({
        reading,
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
        last ? PERIOD : FIRST_PERIOD,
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
