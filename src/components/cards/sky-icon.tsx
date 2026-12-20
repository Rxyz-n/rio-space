import type { ComponentChildren } from "preact";
import { useId } from "preact/hooks";

import type { Moment } from "@/model/weather";
import { clsx } from "@/utils";

/** From top to bottom. */
type Shade = [string, string];

interface Colors {
  sun: Shade;
  ray: string;
  /** The sun of a sunset. */
  lowSun: Shade;
  lowRay: string;
  moon: Shade;
  star: string;
  cloud: Shade;
  /** The cloud behind another one. */
  farCloud: Shade;
  stormCloud: Shade;
  drop: Shade;
  flake: string;
  /** The upper line, the lower line. */
  fog: [string, string];
}

const ON_DARK: Colors = {
  sun: ["#ffdb70", "#ffb429"],
  ray: "#ffb02e",
  lowSun: ["#ffc15e", "#f9743f"],
  lowRay: "#f98a4b",
  moon: ["#faeab8", "#e6c063"],
  star: "#f7e6b0",
  cloud: ["#eef2f7", "#b3bfce"],
  farCloud: ["#a5b1c1", "#7b899c"],
  stormCloud: ["#a7b2c2", "#6f7c90"],
  drop: ["#86c8fb", "#3b93e6"],
  flake: "#b5e3f7",
  fog: ["#b3bfcc", "#8c99a9"],
};
/** Darker, to stand out from a light card. */
const ON_LIGHT: Colors = {
  sun: ["#ffc848", "#f39a0d"],
  ray: "#f0920a",
  lowSun: ["#f9a24a", "#e65a2a"],
  lowRay: "#e66a2c",
  moon: ["#ecbd55", "#cb8a14"],
  star: "#dca12b",
  cloud: ["#b9c5d3", "#8392a6"],
  farCloud: ["#8392a7", "#64738a"],
  stormCloud: ["#7b8a9f", "#536177"],
  drop: ["#4a9fee", "#1669bd"],
  flake: "#45a5d4",
  fog: ["#8392a6", "#a3afbe"],
};

const accent = (color: string) => `var(--card-accent, ${color})`;
const accentShade = ([top, bottom]: Shade): Shade => [
  accent(top),
  accent(bottom),
];
const softAccent = (color: string) => `var(--card-accent-soft, ${color})`;

/** The clouds and the fog in a chosen color too, still apart from what is in front of or behind them. */
function tinted(colors: Colors, color: string): Colors {
  const mix = (gray: string) => `color-mix(in oklab, ${color} 55%, ${gray})`;
  const both = ([a, b]: Shade): Shade => [mix(a), mix(b)];
  return {
    ...colors,
    cloud: both(colors.cloud),
    farCloud: both(colors.farCloud),
    stormCloud: both(colors.stormCloud),
    fog: both(colors.fog),
  };
}

export const CLOUD =
  "M16 47a11.2 11.2 0 0 1-.8-22.4A15.6 15.6 0 0 1 45 22.2 12.5 12.5 0 0 1 47.5 47Z";
export const BOLT = "M38 36 23.5 53.5H32L28.5 67 45 48.5H36L41.5 36Z";
// Around their own middle.
const DISC = "M-12.8 0a12.8 12.8 0 1 0 25.6 0 12.8 12.8 0 1 0-25.6 0Z";
const MOON = "M5-17A17.5 17.5 0 1 0 17 6 14 14 0 0 1 5-17Z";
const STAR =
  "M0-4.6C.7-1.2 1.2-.7 4.6 0 1.2.7.7 1.2 0 4.6-.7 1.2-1.2.7-4.6 0-1.2-.7-.7-1.2 0-4.6Z";
const DROP =
  "M0-6C2.8-2.2 3.9-.4 3.9 1.7a3.9 3.9 0 0 1-7.8 0C-3.9-.4-2.8-2.2 0-6Z";
const RAYS = Array.from({ length: 8 }, (_, i) => i * 45);

interface ShadedProps {
  d: string;
  shade: Shade;
  transform?: string;
}

function Shaded({ d, shade: [top, bottom], transform }: ShadedProps) {
  const id = useId();
  return (
    <>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop stop-color={top} />
        <stop offset="1" stop-color={bottom} />
      </linearGradient>
      <path d={d} fill={`url(#${id})`} transform={transform} />
    </>
  );
}

interface AtProps {
  x: number;
  y: number;
  scale?: number;
  children: ComponentChildren;
}

const At = ({ x, y, scale = 1, children }: AtProps) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>{children}</g>
);

interface SunProps {
  shade: Shade;
  ray: string;
}

const Sun = ({ shade, ray }: SunProps) => (
  <>
    {RAYS.map((angle) => (
      <path
        key={angle}
        d="M0-18.2V-22.6"
        stroke={softAccent(ray)}
        stroke-width="4.4"
        transform={`rotate(${angle})`}
      />
    ))}
    <Shaded d={DISC} shade={accentShade(shade)} />
  </>
);

interface DropsProps {
  shade: Shade;
  /** The middle of each. */
  at: [number, number][];
  scale?: number;
}

const Drops = ({ shade, at, scale }: DropsProps) =>
  at.map(([x, y]) => (
    <At key={x} x={x} y={y} scale={scale}>
      <Shaded d={DROP} shade={accentShade(shade)} transform="rotate(16)" />
    </At>
  ));

interface DrawingProps {
  sky: Moment["sky"];
  day: boolean;
  colors: Colors;
}

function Drawing({ sky, day, colors }: DrawingProps) {
  const star = accent(colors.star);
  if (sky === "clear")
    return day ? (
      <At x={34} y={34} scale={1.28}>
        <Sun shade={colors.sun} ray={colors.ray} />
      </At>
    ) : (
      <>
        <At x={32} y={36} scale={1.35}>
          <Shaded d={MOON} shade={accentShade(colors.moon)} />
        </At>
        <At x={51} y={17} scale={1.35}>
          <path d={STAR} fill={star} />
        </At>
        <At x={59} y={32} scale={0.8}>
          <path d={STAR} fill={star} />
        </At>
      </>
    );
  if (sky === "partly")
    return (
      <>
        {day ? (
          <At x={45} y={22} scale={0.86}>
            <Sun shade={colors.sun} ray={colors.ray} />
          </At>
        ) : (
          <>
            <At x={45} y={22} scale={0.95}>
              <Shaded d={MOON} shade={accentShade(colors.moon)} />
            </At>
            <At x={60} y={9} scale={0.8}>
              <path d={STAR} fill={star} />
            </At>
          </>
        )}
        <At x={-1} y={10}>
          <Shaded d={CLOUD} shade={colors.cloud} />
        </At>
      </>
    );
  if (sky === "cloudy")
    return (
      <>
        <At x={24} y={3.5} scale={0.66}>
          <Shaded d={CLOUD} shade={colors.farCloud} />
        </At>
        <At x={0} y={11}>
          <Shaded d={CLOUD} shade={colors.cloud} />
        </At>
      </>
    );
  if (sky === "sunrise" || sky === "sunset") {
    const low = sky === "sunset";
    const ray = low ? colors.lowRay : colors.ray;
    return (
      <>
        {/* Cut off at the horizon. */}
        <svg x="0" y="0" width="68" height="46" aria-hidden="true">
          <At x={34} y={46} scale={1.28}>
            <Sun shade={low ? colors.lowSun : colors.sun} ray={ray} />
          </At>
        </svg>
        <g stroke={softAccent(ray)} stroke-width="4.6">
          <path d="M6 53H62" />
          <path d="M20 62H48" opacity="0.55" />
        </g>
      </>
    );
  }
  return (
    <>
      <At x={2} y={-3}>
        <Shaded
          d={CLOUD}
          shade={sky === "storm" ? colors.stormCloud : colors.cloud}
        />
      </At>
      {sky === "fog" && (
        <g stroke-width="4.4">
          <path d="M9 52H41M50 52H59" stroke={colors.fog[0]} />
          <path d="M15 61H23M32 61H54" stroke={colors.fog[1]} />
        </g>
      )}
      {sky === "rain" && (
        <Drops
          shade={colors.drop}
          scale={1.12}
          at={[
            [19, 54],
            [34, 58],
            [49, 54],
          ]}
        />
      )}
      {sky === "snow" && (
        <path d={FLAKES} stroke={accent(colors.flake)} stroke-width="2.7" />
      )}
      {sky === "storm" && (
        <>
          <Shaded d={BOLT} shade={accentShade(colors.sun)} />
          <Drops
            shade={colors.drop}
            at={[
              [15, 54],
              [54, 54],
            ]}
          />
        </>
      )}
    </>
  );
}

/** Three stars of six arms. */
const FLAKES = [
  [19, 54.5],
  [34, 59],
  [49, 54.5],
]
  .map(
    ([x, y]) =>
      `M${x} ${y - 5.2}v10.4M${x - 4.5} ${y - 2.6}l9 5.2M${x - 4.5} ${y + 2.6}l9-5.2`,
  )
  .join("");

interface Props {
  sky: Moment["sky"];
  name: string;
  day: boolean;
  /** Whether the card is light. */
  light: boolean;
  /** Chosen for the icons: everything is in it, the clouds and the fog less so. */
  color?: string;
  class: string;
}

/** Each thing in the sky has its own colors. The card's accent color goes to all but the clouds and the fog. */
export function SkyIcon({ sky, name, day, light, color, class: size }: Props) {
  const colors = light ? ON_LIGHT : ON_DARK;
  return (
    <svg
      class={clsx("block flex-none", size)}
      viewBox="0 0 68 68"
      fill="none"
      stroke-linecap="round"
      stroke-linejoin="round"
      role="img"
      aria-label={name}
    >
      <title>{name}</title>
      <Drawing
        sky={sky}
        day={day}
        colors={color ? tinted(colors, color) : colors}
      />
    </svg>
  );
}
