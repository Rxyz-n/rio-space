import { Separator } from "@/components/ui/separator";
import { useNow } from "@/hooks/use-now";
import { useWeather } from "@/hooks/use-weather";
import type { CardData } from "@/model/types";
import type { Moment } from "@/model/weather";
import {
  compass,
  describeSky,
  describeWind,
  HOUR,
  upcoming,
} from "@/model/weather";
import { clsx } from "@/utils";

/** Columns under the line; narrow cards hide the last two. */
const SHOWN = 7;
const MESSAGES = {
  loading: "Loading…",
  missing: "City not found",
  offline: "Can't load the weather",
};

interface Props {
  data: CardData["weather"];
}

export function Weather({ data }: Props) {
  const now = useNow(false).getTime();
  const weather = useWeather(data.city);
  if (!data.city) return <Message text="No city" />;
  if (typeof weather === "string") return <Message text={MESSAGES[weather]} />;
  const { place, offset, hours, days } = weather;
  const current = hours.find((h) => h.time <= now && now < h.time + HOUR);
  // A saved forecast that has run out, until the new one arrives.
  if (!current) return <Message text={MESSAGES.loading} />;
  const today = days.findLast((d) => d.time <= now);
  const [sky, name] = describeSky(current.code);
  return (
    <div class="flex size-full flex-col justify-between text-[length:calc(max(10px,min(100cqw/23,100cqh/13))*var(--ts))] leading-[calc(1.3*var(--lh))]">
      <div class="flex flex-none items-start justify-between gap-[0.5em]">
        <div class="min-w-0 text-start whitespace-nowrap">
          <div class={clsx("font-bold", ROOMY)} title={place.fullName}>
            {place.name}
          </div>
          {/* The smallest cards only have room for this number. */}
          <div class="card-accent text-[max(10px,min(2.7em,50cqw))] leading-[1.15] font-normal">
            {degrees(current.temp)}
            <span class="align-[0.75em] text-[0.45em] opacity-70 @max-[110px]:hidden">
              C
            </span>
          </div>
          <div class={clsx("font-normal", ROOMY)}>
            {describeWind(current.wind)}{" "}
            <span class="opacity-70">
              {current.wind} km/h {compass(current.from)}
            </span>
          </div>
          {today && (
            <div class={clsx("font-normal", ROOMY)}>
              <span class="opacity-70">High</span> {degrees(today.high)}&ensp;
              <span class="opacity-70">Low</span> {degrees(today.low)}
            </div>
          )}
        </div>
        <SkyIcon
          class="size-[min(4.5em,100cqh)] @max-[110px]:hidden"
          sky={sky}
          name={name}
          day={current.day}
        />
      </div>
      <Forecast
        moments={upcoming(hours, days, now).slice(0, SHOWN)}
        offset={offset}
      />
    </div>
  );
}

/** Lines that need a card tall enough for more than the temperature. */
const ROOMY = "truncate [@container(height<70px)]:hidden";

interface MessageProps {
  text: string;
}

const Message = ({ text }: MessageProps) => (
  <div class="text-[length:calc(15px*var(--ts))] leading-[calc(1.3*var(--lh))]">
    {text}
  </div>
);

/** Adding 0 turns -0 into 0. */
const degrees = (temp: number) => `${Math.round(temp) + 0}°`;

interface ForecastProps {
  moments: Moment[];
  /** The place's time zone: ms ahead of UTC. */
  offset: number;
}

/** Hidden when the card is too small for it. */
const Forecast = ({ moments, offset }: ForecastProps) => (
  <div class="flex-none @max-[190px]:hidden [@container(height<125px)]:hidden">
    {/* In the text color, to suit any card. */}
    <Separator class="mb-[0.5em] bg-current/20" />
    <div class="flex justify-between text-center tabular-nums @max-[235px]:[&>:nth-child(n+6)]:hidden">
      {moments.map((m) => (
        <div key={m.time} class="flex flex-col items-center">
          <div class="font-normal opacity-70">
            {new Date(m.time + offset).toISOString().slice(11, 16)}
          </div>
          <SkyIcon
            class="my-[0.15em] size-[1.7em]"
            sky={m.sky}
            name={m.name}
            day={m.day}
          />
          <div class="font-bold">{degrees(m.temp)}</div>
        </div>
      ))}
    </div>
  </div>
);

const CLOUD = "M18 50a12 12 0 0 1 1-24 16 16 0 0 1 30-3 13.5 13.5 0 0 1 2 27Z";
const DROPS = "M22 55l-3 7M34 55l-3 7M46 55l-3 7";
const FLAKES = "M21 59h.01M33 59h.01M45 59h.01M27 65h.01M39 65h.01";
const MOON = "M4-13A13.5 13.5 0 1 0 13 5 11 11 0 0 1 4-13Z";
const RAYS = Array.from({ length: 12 }, (_, i) => i * 30);
const ACCENT = "var(--card-accent, currentcolor)";
const YELLOW = "var(--card-accent, #ffc94d)";
const ORANGE = "var(--card-accent-soft, #ff9f2e)";

const Sun = () => (
  <>
    {RAYS.map((angle) => (
      <path
        key={angle}
        d="M-3.6-10 0-18 3.6-10Z"
        fill={ORANGE}
        transform={`rotate(${angle})`}
      />
    ))}
    <circle r="11.5" fill={YELLOW} />
  </>
);

interface SkyIconProps {
  sky: Moment["sky"];
  name: string;
  day: boolean;
  class: string;
}

/** Clouds and fog are in the text color, to suit any card; the rest is in the accent color. Until one is chosen, the sun and lightning have their own colors. */
function SkyIcon({ sky, name, day, class: size }: SkyIconProps) {
  const alone = sky === "clear";
  const horizon = sky === "sunrise" || sky === "sunset";
  return (
    <svg
      class={clsx("block flex-none", size)}
      viewBox="0 0 68 68"
      fill="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      role="img"
      aria-label={name}
    >
      <title>{name}</title>
      {horizon && (
        <>
          {/* Cut off at the horizon. */}
          <svg x="0" y="0" width="68" height="44" aria-hidden="true">
            <g transform="translate(34 44) scale(1.7)">
              <Sun />
            </g>
          </svg>
          <path d="M6 52h56" stroke={ORANGE} stroke-width="5" />
        </>
      )}
      {(alone || sky === "partly") && (
        <g
          transform={alone ? "translate(34 34) scale(1.7)" : "translate(47 19)"}
        >
          {day ? <Sun /> : <path d={MOON} fill={ACCENT} />}
        </g>
      )}
      {!alone && !horizon && (
        <path
          d={CLOUD}
          // Lets the cloud stand out from a moon of the same color.
          class={clsx(sky === "partly" && !day && "opacity-75")}
        />
      )}
      {sky === "rain" && <path d={DROPS} stroke={ACCENT} stroke-width="3" />}
      {sky === "snow" && <path d={FLAKES} stroke={ACCENT} stroke-width="5" />}
      {sky === "fog" && (
        <path d="M12 57h40M20 64h32" stroke="currentColor" stroke-width="3.5" />
      )}
      {sky === "storm" && (
        <path d="M36 44 26 56h8l-3 10 12-13h-8l4-9Z" fill={YELLOW} />
      )}
    </svg>
  );
}
