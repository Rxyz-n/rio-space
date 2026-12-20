import { useRef, useState } from "preact/hooks";

import { ColorField } from "@/components/ui/color-field";
import { IconButton } from "@/components/ui/icon-button";
import { NumberField } from "@/components/ui/number-field";
import { MAX_STOPS } from "@/model/constants";
import { addStop } from "@/model/gradient";
import type { Stop } from "@/model/types";
import { GradientBar } from "./gradient-bar";

interface Props {
  stops: Stop[];
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (stops: Stop[], key?: string) => void;
}

/** The colors of a gradient on a bar, and the fields of the one selected there. */
export function StopsField({ stops, onChange }: Props) {
  const [selected, setSelected] = useState(0);
  // Undo or a change of fill can leave fewer stops than before.
  const index = Math.min(selected, stops.length - 1);
  const stop = stops[index];

  const setStop = (i: number, patch: Partial<Stop>, key: string) =>
    onChange(stops.with(i, { ...stops[i], ...patch }), `stop.${i}.${key}`);
  // A drag on the bar outlives many renders: always write to the latest stops.
  const latest = useRef(setStop);
  latest.current = setStop;

  return (
    <>
      <GradientBar
        stops={stops}
        selected={index}
        onSelect={setSelected}
        onMove={(i, at) => latest.current(i, { at }, "at")}
      />
      <ColorField
        label="Gradient color"
        value={stop.color}
        onChange={(color) => setStop(index, { color }, "color")}
      />
      <NumberField
        tag="%"
        label="Color opacity"
        max={100}
        value={stop.opacity}
        onChange={(opacity) => setStop(index, { opacity }, "opacity")}
      />
      <NumberField
        tag="Pos %"
        label="Color position"
        max={100}
        value={stop.at}
        onChange={(at) => setStop(index, { at }, "at")}
      />
      <div class="flex justify-end">
        {stops.length < MAX_STOPS && (
          <IconButton
            icon="plus"
            label="Add color"
            onClick={() => {
              onChange(addStop(stops));
              setSelected(stops.length);
            }}
          />
        )}
        <IconButton
          icon="minus"
          label="Delete color"
          disabled={stops.length <= 2}
          onClick={() => {
            onChange(stops.toSpliced(index, 1));
            setSelected(Math.max(0, index - 1));
          }}
        />
      </div>
    </>
  );
}
