import {
  CIRCUIT,
  effectCount,
  particle,
  traceShift,
  waveLayers,
} from "@/model/effect";
import type { Effect } from "@/model/types";
import { clsx } from "@/utils";

interface Props {
  effect: Effect;
  /** Size of the box it fills, px: the larger, the more of them. */
  w: number;
  h: number;
  /** On the page: larger petals. */
  big?: boolean;
}

/** Petals, snow, stars, waves, a honeycomb... moving over a card or the page. */
export function EffectLayer({ effect, w, h, big = false }: Props) {
  const { type, color, speed } = effect;
  if (type === "none") return null;
  return (
    <div
      aria-hidden="true"
      class={clsx("fx", `fx-${type}`)}
      style={{
        ...(color && { "--fx": color }),
        // How much longer each movement takes than as made: effects.css multiplies every duration and delay by it.
        "--k": 100 / speed,
      }}
    >
      {type === "waves" ? (
        waveLayers(big).map((vars, i) => <s key={i} style={vars} />)
      ) : type === "hex" ? (
        <u />
      ) : type === "circuit" ? (
        <Traces w={w} h={h} />
      ) : (
        Array.from({ length: effectCount(effect, w, h) }, (_, i) => (
          <i key={i} style={particle(type, i, big)} />
        ))
      )}
      {type === "stars" && <u />}
    </div>
  );
}

/** Circuit's traces at their own size, each kept to its edge, so the lines are as thin on any card. Each has its pad, and a light running from the edge to the pad over wider, fainter lines that glow around it. */
function Traces({ w, h }: { w: number; h: number }) {
  return (
    <svg aria-hidden="true">
      {CIRCUIT.map((trace, i) => {
        const { x, y } = traceShift(trace, w, h);
        return (
          <g
            key={i}
            transform={`translate(${x} ${y})`}
            style={{ "--t": `${trace.t}s`, "--d": `${-trace.d0}s` }}
          >
            <path d={trace.d} />
            <circle cx={trace.x} cy={trace.y} r={3} />
            <path class="run glow far" d={trace.d} pathLength={100} />
            <path class="run glow" d={trace.d} pathLength={100} />
            <path class="run" d={trace.d} pathLength={100} />
          </g>
        );
      })}
    </svg>
  );
}
