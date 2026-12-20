import { Separator } from "@/components/ui/separator";
import { useNow } from "@/hooks/use-now";
import { useWeather } from "@/hooks/use-weather";
import type { CardOf } from "@/model/types";
import type { Moment } from "@/model/weather";
import {
  compass,
  describeSky,
  describeWind,
  HOUR,
  upcoming,
} from "@/model/weather";
import { clsx } from "@/utils";
import { isDark } from "@/utils/style";
import { SkyIcon } from "./sky-icon";

/** Columns under the line; narrow cards hide the last two. */
const SHOWN = 7;
const MESSAGES = {
  loading: "Loading…",
  missing: "City not found",
  offline: "Can't load the weather",
};

interface Props {
  card: CardOf<"weather">;
}

export function Weather({ card: { data, style } }: Props) {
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
  const light = isDark(style.text.color);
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
          light={light}
        />
      </div>
      <Forecast
        moments={upcoming(hours, days, now).slice(0, SHOWN)}
        offset={offset}
        light={light}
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
  light: boolean;
}

/** Hidden when the card is too small for it. */
const Forecast = ({ moments, offset, light }: ForecastProps) => (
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
            light={light}
          />
          <div class="font-bold">{degrees(m.temp)}</div>
        </div>
      ))}
    </div>
  </div>
);
