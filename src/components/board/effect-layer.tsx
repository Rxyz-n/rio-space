import { effectCount, particle, waveLayers } from "@/model/effect";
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

/** Petals, snow, stars, waves... moving over a card or the page. */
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
      {type === "waves"
        ? waveLayers(big).map((vars, i) => <s key={i} style={vars} />)
        : Array.from({ length: effectCount(effect, w, h) }, (_, i) => (
            <i key={i} style={particle(type, i, big)} />
          ))}
      {type === "stars" && <u />}
    </div>
  );
}
