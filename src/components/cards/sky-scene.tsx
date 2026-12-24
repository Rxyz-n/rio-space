import type { Align } from "@/model/types";
import { clsx } from "@/utils";
import { WHOLE_CARD } from "./styles";

export interface Scene {
  /** From top to bottom. Dark enough for light text to reach a contrast of 4.5:1 without a shadow; so are the hills. */
  sky: [string, string, string];
  /** Far, near. */
  hills: [string, string];
  /** For dark text. */
  pale: Pick<Scene, "sky" | "hills">;
  /** The sun or the moon. */
  orb: string;
  /** Half behind the hills. */
  low?: boolean;
  night?: boolean;
}

export const DAWN: Scene = {
  sky: ["#2f3f7d", "#85507f", "#a2554f"],
  hills: ["#6b3f63", "#3d2a4c"],
  pale: {
    sky: ["#ced8f4", "#f7d8d6", "#ffe6c6"],
    hills: ["#d9c8d6", "#c8b6ca"],
  },
  orb: "#ffd9a0",
  low: true,
};
export const DAY: Scene = {
  sky: ["#0d4c80", "#125f94", "#176c99"],
  hills: ["#2f6b3c", "#1d4a2c"],
  pale: {
    sky: ["#aed6f3", "#c3e2f7", "#d7edf9"],
    hills: ["#bfe0b8", "#aad2a9"],
  },
  orb: "#ffc94d",
};
export const DUSK: Scene = {
  sky: ["#2b2f6e", "#8f3a63", "#ad4b2c"],
  hills: ["#63304f", "#371f3d"],
  pale: {
    sky: ["#cdc9ee", "#f4cacd", "#ffd9b8"],
    hills: ["#d0bad3", "#bda9c6"],
  },
  orb: "#ffb86b",
  low: true,
};
export const NIGHT: Scene = {
  sky: ["#0a0f2a", "#161f4a", "#2a3468"],
  hills: ["#1a2347", "#0f1530"],
  pale: {
    sky: ["#c3c8ee", "#d0d3f3", "#dedef7"],
    hills: ["#c3c2e4", "#b5b3db"],
  },
  orb: "#e9e4d4",
  night: true,
};

/** Scene for an hour from 0 to 23. */
function sceneAt(hour: number): Scene {
  if (hour >= 5 && hour < 7) return DAWN;
  if (hour >= 7 && hour < 17) return DAY;
  if (hour >= 17 && hour < 19) return DUSK;
  return NIGHT;
}

/** x, y, radius. */
const STARS = [
  [18, 22, 1.2],
  [52, 60, 0.8],
  [84, 14, 1],
  [118, 44, 1.3],
  [150, 74, 0.8],
  [176, 20, 0.9],
  [212, 52, 1.1],
  [246, 12, 0.8],
  [270, 70, 1],
  [304, 30, 1.2],
  [340, 64, 0.8],
  [376, 18, 1],
];

interface ColorProps {
  color: string;
}

export const Stars = ({ color }: ColorProps) => (
  <svg
    aria-hidden="true"
    class="absolute inset-0 size-full"
    viewBox="0 0 400 100"
    preserveAspectRatio="xMidYMin slice"
    fill={color}
  >
    {STARS.map(([x, y, r]) => (
      <circle key={x} cx={x} cy={y} r={r} />
    ))}
  </svg>
);

interface OrbProps extends ColorProps {
  night?: boolean;
}

/** The sun or the moon in its glow, around 0, with a radius of 50. */
export const Orb = ({ color, night }: OrbProps) => (
  <g fill={color}>
    <circle r="50" class="opacity-(--soft)" />
    <circle r="41" class="opacity-(--hover)" />
    <circle r="31" />
    {night && (
      <g class="fill-shade/(--soft)">
        <circle cx="-10" cy="-12" r="8" />
        <circle cx="13" cy="4" r="6" />
        <circle cx="-7" cy="15" r="5" />
      </g>
    )}
  </g>
);

interface HillsProps {
  colors: Scene["hills"];
}

export const Hills = ({ colors }: HillsProps) => (
  <svg
    aria-hidden="true"
    class="absolute inset-x-0 bottom-0 h-[45%] w-full"
    viewBox="0 0 100 100"
    preserveAspectRatio="none"
  >
    <path d="M0 50C18 5 34 15 52 45S82 55 100 20V100H0Z" fill={colors[0]} />
    <path d="M0 75C25 35 45 60 62 78S88 80 100 62V100H0Z" fill={colors[1]} />
  </svg>
);

interface Props {
  hour: number;
  /** Alignment of the text: the sun or moon goes on the other side. */
  align: Align;
  /** For dark text. */
  light: boolean;
}

/** A landscape that fills the whole card, padding included: a large sun or moon behind hills that are low under the words. */
export function SkyScene({ hour, align, light }: Props) {
  const scene = sceneAt(hour);
  const { orb, low, night } = scene;
  const { sky, hills } = light ? scene.pale : scene;
  return (
    <div
      class={clsx("pointer-events-none", WHOLE_CARD)}
      style={{ background: `linear-gradient(${sky.join(", ")})` }}
    >
      {night && <Stars color={orb} />}
      {/* The words are at the left here; the other way around, all of it is mirrored. */}
      <div class={clsx("absolute inset-0", align === "end" && "-scale-x-100")}>
        <svg
          aria-hidden="true"
          class={clsx(
            "absolute right-[6%] aspect-square h-[62%] max-w-[55%] [@container(aspect-ratio>2.4)]:right-[9%]",
            low
              ? "top-[16%] [@container(aspect-ratio>2.4)]:top-[7%] [@container(aspect-ratio>2.4)]:h-[115%]"
              : "top-[6%] [@container(aspect-ratio>2.4)]:top-[8%] [@container(aspect-ratio>2.4)]:h-4/5",
          )}
          viewBox="-50 -50 100 100"
        >
          <Orb color={orb} night={night} />
        </svg>
        <svg
          aria-hidden="true"
          class="absolute inset-x-0 bottom-0 h-[62%] w-full [@container(aspect-ratio>2.4)]:h-[46%]"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <path
            d="M0 72C20 62 34 70 50 58S76 12 100 30V100H0Z"
            fill={hills[0]}
          />
          <path
            d="M0 92C26 80 44 92 62 74S88 48 100 62V100H0Z"
            fill={hills[1]}
          />
        </svg>
      </div>
    </div>
  );
}
