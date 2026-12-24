import { useId } from "preact/hooks";

import type { Moment } from "@/model/weather";
import { clsx } from "@/utils";
import { BOLT, CLOUD } from "./sky-icon";
import type { Scene } from "./sky-scene";
import { DAWN, DAY, DUSK, Hills, NIGHT, Orb, Stars } from "./sky-scene";
import { WHOLE_CARD } from "./styles";

interface Scenery extends Pick<Scene, "sky" | "hills"> {
  /** Behind, in front. */
  clouds?: [string, string];
}

/** For light text. Like those of a greeting, dark enough for light text to reach a contrast of 4.5:1 without a shadow. */
const SCENERIES: Record<Moment["sky"], Scenery> = {
  clear: DAY,
  partly: DAY,
  sunrise: DAWN,
  sunset: DUSK,
  cloudy: {
    sky: ["#2c3e51", "#384c60", "#44596d"],
    hills: ["#36524a", "#223832"],
    clouds: ["#627891", "#7c90a7"],
  },
  rain: {
    sky: ["#1c2b3d", "#293d52", "#375069"],
    hills: ["#28443f", "#182c2a"],
    clouds: ["#4a6078", "#5d748c"],
  },
  storm: {
    sky: ["#151729", "#24263f", "#3b3b5a"],
    hills: ["#23293f", "#141828"],
    clouds: ["#3c415f", "#50567a"],
  },
  snow: {
    sky: ["#22324a", "#2d425d", "#385070"],
    hills: ["#445a74", "#50667f"],
    clouds: ["#566d86", "#6c8098"],
  },
  fog: {
    sky: ["#2f3b45", "#3a4751", "#44525d"],
    hills: ["#3f4d57", "#303c45"],
  },
};

const PALE_DAY: Scenery = {
  sky: ["#aed6f3", "#c3e2f7", "#d7edf9"],
  hills: ["#bfe0b8", "#aad2a9"],
};
/** For dark text. The clouds are those above. */
const PALE: Record<Moment["sky"] | "night", Scenery> = {
  clear: PALE_DAY,
  partly: PALE_DAY,
  sunrise: {
    sky: ["#ced8f4", "#f7d8d6", "#ffe6c6"],
    hills: ["#d9c8d6", "#c8b6ca"],
  },
  sunset: {
    sky: ["#cdc9ee", "#f4cacd", "#ffd9b8"],
    hills: ["#d0bad3", "#bda9c6"],
  },
  night: {
    sky: ["#c3c8ee", "#d0d3f3", "#dedef7"],
    hills: ["#c3c2e4", "#b5b3db"],
  },
  cloudy: {
    sky: ["#cad9e6", "#d6e2ed", "#e2ebf2"],
    hills: ["#c2d8ca", "#b1cbbc"],
  },
  rain: {
    sky: ["#b3cee5", "#c3d9eb", "#d4e4f2"],
    hills: ["#b3d2ca", "#a4c6bf"],
  },
  storm: {
    sky: ["#c0c0e2", "#cdcbe9", "#dbd8ef"],
    hills: ["#bcbcdb", "#aeaed1"],
  },
  snow: {
    sky: ["#caddef", "#d7e6f4", "#e4eff8"],
    hills: ["#eef4fa", "#f8fbfe"],
  },
  fog: {
    sky: ["#d5dde4", "#dee5ea", "#e7edf0"],
    hills: ["#cbd7d7", "#bfcdcd"],
  },
};
/** Snow and small clouds there. */
const PALE_WHITE = "#fafcfe";

/** A little of the page's Card color behind the text. */
const VEIL =
  "bg-linear-to-r from-(--page-card)/20 via-(--page-card)/7 via-45% to-transparent to-65%";

/** Fainter behind the text. */
const FADE =
  "absolute inset-0 size-full [mask-image:linear-gradient(to_right,rgb(17_18_21/0.15)_35%,rgb(17_18_21/0.7))]";

/** What falls, spread evenly over a square that repeats. */
const TILE = 120;
const FALLING = Array.from({ length: 16 }, (_, i) => [
  4 + ((i * 0.7549) % 1) * 112,
  3 + ((i * 0.5698) % 1) * 100,
]);

interface FallingProps {
  snow: boolean;
  light: boolean;
}

function Falling({ snow, light }: FallingProps) {
  const id = useId();
  return (
    <svg aria-hidden="true" class={FADE}>
      <pattern id={id} width={TILE} height={TILE} patternUnits="userSpaceOnUse">
        {FALLING.map(([x, y], i) =>
          snow ? (
            <circle
              key={x}
              cx={x}
              cy={y}
              r={1 + (i % 4) * 0.45}
              fill={light ? PALE_WHITE : "#eaf1f8"}
            />
          ) : (
            <path
              key={x}
              d={`M${x} ${y}l-3 ${9 + (i % 3) * 2}`}
              stroke={light ? "#2f78bd" : "#a9cdf0"}
              stroke-width="1.2"
              stroke-linecap="round"
            />
          ),
        )}
      </pattern>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** Banks of fog, in % of the card: left, top. */
const BANKS = [
  [58, 28],
  [48, 43],
  [54, 58],
  [-10, 74],
  [20, 88],
];

/** For what is in the sky. */
const RIGHT = "absolute right-0 w-[min(68cqw,102cqh)] overflow-visible";

interface Props {
  sky: Moment["sky"];
  day: boolean;
  /** For dark text. */
  light: boolean;
}

/** A landscape under the weather now, over the whole card. The sun, the moon and the clouds are at the right, away from the text. */
export function WeatherScene({ sky, day, light }: Props) {
  const low = sky === "sunrise" || sky === "sunset";
  const bright = sky === "clear" || sky === "partly";
  const night = !day && !low;
  const clearNight = night && bright;
  const { clouds } = SCENERIES[sky];
  const { sky: colors, hills } = light
    ? PALE[clearNight ? "night" : sky]
    : clearNight
      ? NIGHT
      : SCENERIES[sky];
  return (
    <div
      class={clsx("pointer-events-none", WHOLE_CARD)}
      style={{ background: `linear-gradient(${colors.join(", ")})` }}
    >
      {clearNight && (
        <div class={FADE}>
          <Stars color={NIGHT.orb} />
        </div>
      )}
      <svg
        aria-hidden="true"
        class={clsx(RIGHT, low ? "bottom-[22%]" : "top-0")}
        viewBox={low ? "0 0 60 36" : "0 0 60 50"}
      >
        {low && (
          <g transform="translate(38 18) scale(0.36)">
            <Orb color={(sky === "sunrise" ? DAWN : DUSK).orb} />
          </g>
        )}
        {bright && (
          <g transform="translate(37 25) scale(0.34)">
            <Orb color={(day ? DAY : NIGHT).orb} night={!day} />
          </g>
        )}
        {sky === "partly" && (
          <path
            d={CLOUD}
            transform="translate(17 20) scale(0.5)"
            fill={light ? PALE_WHITE : day ? "#b9d3e6" : "#56628f"}
          />
        )}
        {clouds && (
          <>
            <path
              d={CLOUD}
              transform="translate(28 -6) scale(0.6)"
              fill={clouds[0]}
            />
            <path
              d={CLOUD}
              transform="translate(40 7) scale(0.55)"
              fill={clouds[0]}
            />
            <path
              d={CLOUD}
              transform="translate(13 4) scale(0.62)"
              fill={clouds[1]}
            />
          </>
        )}
      </svg>
      <Hills colors={hills} />
      {sky === "fog" &&
        BANKS.map(([left, top]) => (
          <div
            key={top}
            class="absolute h-[5.5%] w-3/4 rounded-full bg-[#c4d0d8]/20"
            style={{ left: `${left}%`, top: `${top}%` }}
          />
        ))}
      {/* Clouds and fog by night. */}
      {night && !bright && !light && (
        <div class="absolute inset-0 bg-[#0a0f2a]/50" />
      )}
      {sky === "storm" && (
        <svg
          aria-hidden="true"
          class={clsx(RIGHT, "top-0")}
          viewBox="0 0 60 50"
        >
          <path
            d={BOLT}
            transform="translate(13 5) scale(0.75)"
            fill="#ffcf5a"
          />
        </svg>
      )}
      {(sky === "rain" || sky === "storm" || sky === "snow") && (
        <Falling snow={sky === "snow"} light={light} />
      )}
      <div class={clsx("absolute inset-0", VEIL)} />
    </div>
  );
}
