import { Fragment } from "preact";

import { ACCENT_ACTION, Message, Offline } from "@/components/shared/message";
import {
  LED_TRIM,
  ONE_LINE,
  SECONDARY,
  TRIM,
  TRIM_END,
  TRIM_START,
} from "@/components/shared/styles";
import { useNow } from "@/hooks/use-now";
import { useWeather } from "@/hooks/use-weather";
import { LED_FONT } from "@/model/constants";
import type { CardOf, Style } from "@/model/types";
import { clsx } from "@/utils";
import { isDark } from "@/utils/color";
import { HOUR } from "@/utils/date";
import type { Day, Hour, Moment, Place } from "./model";
import { describeSky, sceneryAt, sunArc, upcoming } from "./model";
import { SkyIcon } from "./sky-icon";
import { WeatherScene } from "./weather-scene";

const TEXT =
  "text-[length:calc(var(--base)*var(--ts))] leading-[calc(1.3*var(--lh))]";

/** For the city and the hours ahead: bold, or as bold as the card when that is more. */
const bold = ({ weight }: Style["text"]) => ({
  fontWeight: Math.max(700, weight),
});

/** Adding 0 turns -0 into 0. */
const degrees = (temp: number) => `${Math.round(temp) + 0}°`;

const range = ({ high, low }: Day) => `↑${degrees(high)}\u2002↓${degrees(low)}`;

interface Props {
  card: CardOf<"weather">;
  /** Opens the card's settings. */
  onEdit: () => void;
}

export function Weather({ card, onEdit }: Props) {
  const { data, style } = card;
  const now = useNow(false).getTime();
  const { weather, loading, retry } = useWeather(data.city);
  if (!data.city)
    return (
      <Message
        icon="sun"
        title="No city yet"
        text="Choose one to see its weather."
        keepButton
      >
        <button type="button" class={ACCENT_ACTION} onClick={onEdit}>
          Choose city
        </button>
      </Message>
    );
  if (weather === "missing")
    return (
      <Message
        icon="search"
        title="City not found"
        text={`Check how “${data.city}” is spelled, or try its English name.`}
        keepButton
      >
        <button type="button" class={ACCENT_ACTION} onClick={onEdit}>
          Change city
        </button>
      </Message>
    );
  if (weather === "offline")
    return (
      <Offline
        title="Can't load the weather"
        text="It shows up here once you're back online."
        loading={loading}
        onRetry={retry}
      />
    );
  const current =
    weather !== "loading" &&
    weather.hours.find((h) => h.time <= now && now < h.time + HOUR);
  // A saved forecast that has run out, until the new one arrives.
  if (!current) return <Message icon="sun" title="Loading the weather…" />;
  const { place, offset, hours, days } = weather;
  const today = days.findLast((d) => d.time <= now);
  if (data.look === "scene")
    return (
      <Scene
        place={place}
        current={current}
        today={today}
        text={style.text}
        sky={sceneryAt(describeSky(current.code)[0], days, now)}
      />
    );
  return (
    <Forecast
      place={place}
      current={current}
      today={today}
      style={style}
      now={now}
      arc={sunArc(days, now)}
      moments={upcoming(hours, days, now).slice(0, COLUMNS.length)}
      offset={offset}
    />
  );
}

interface NowProps {
  place: Place;
  current: Hour;
  today: Day | undefined;
}

interface AloneProps {
  temp: number;
  text: Style["text"];
  /** When it shows. */
  class: string;
}

/** Only the temperature, for the smallest cards. */
const Alone = ({ temp, text, class: className }: AloneProps) => (
  <div
    class={clsx(
      "card-accent w-full flex-none text-[length:calc(min(100cqh,40cqw)*var(--ts))] leading-[calc(1.15*var(--lh))]",
      text.trim && TRIM,
      text.trim && text.font === LED_FONT && LED_TRIM,
      className,
    )}
  >
    {degrees(temp)}
  </div>
);

interface SceneProps extends NowProps {
  text: Style["text"];
  sky: Moment["sky"];
}

/** Beside the sun and the clouds, which are at the right. */
function Scene({ place, current, today, text, sky }: SceneProps) {
  // Its digits would touch the line above.
  const tall = text.font === LED_FONT && "pt-[0.25em]";
  return (
    <>
      <WeatherScene sky={sky} day={current.day} light={isDark(text.color)} />
      <div
        class={clsx(
          "relative w-full text-start whitespace-nowrap [--base:clamp(11px,min(100cqw/17,100cqh/8),26px)] [@container(height<55px)]:hidden",
          TEXT,
        )}
      >
        <div
          class={clsx(ONE_LINE, "max-w-[56cqw]", text.trim && TRIM_START)}
          style={bold(text)}
          title={place.fullName}
        >
          {place.name}
        </div>
        <div
          class={clsx(
            "card-accent text-[length:calc(min(42cqh,24cqw)*var(--ts))] leading-[calc(1.1*var(--lh))] tabular-nums",
            tall,
          )}
        >
          {degrees(current.temp)}
        </div>
        {/* The high and the low go under the name when they would reach the clouds. */}
        <div
          class={clsx(
            "max-w-[60cqw] whitespace-normal *:inline-block *:max-w-full *:align-bottom",
            text.trim && TRIM_END,
          )}
        >
          <span class={clsx(ONE_LINE, "mr-[0.4em]")}>
            {describeSky(current.code)[1]}
          </span>{" "}
          {today && (
            <span
              class={clsx(
                SECONDARY,
                "whitespace-nowrap tabular-nums [@container(height<70px)]:hidden",
                tall,
              )}
            >
              {range(today)}
            </span>
          )}
        </div>
      </div>
      <Alone
        temp={current.temp}
        text={text}
        class="relative text-start [@container(height>=55px)]:hidden"
      />
    </>
  );
}

/** When each column of the hours ahead is hidden, from the room there is. */
const COLUMNS = [
  "",
  "@max-[6em]:hidden",
  "@max-[9em]:hidden",
  "@max-[12em]:hidden",
  "@max-[18em]:hidden",
  "@max-[24em]:hidden",
  "@max-[27em]:hidden",
];

/** The path of the sun, as wide as the box of 200 x 110 around it but for the icon. */
const ARC = "M16 104A84 84 0 0 1 184 104";

interface ForecastProps extends NowProps {
  style: Style;
  now: number;
  arc: [start: number, end: number];
  moments: Moment[];
  /** The place's time zone: ms ahead of UTC. */
  offset: number;
}

/** The weather now on the path of the sun. The hours ahead are under it on tall cards, beside it on wide ones, and left out on others. */
function Forecast({
  place,
  current,
  today,
  style: { gapX, gapY, text },
  now,
  arc: [start, end],
  moments,
  offset,
}: ForecastProps) {
  const [sky, name] = describeSky(current.code);
  const light = isDark(text.color);
  // The icon stops before the ends, where it would cover the hours.
  const done = Math.min(0.92, Math.max(0.08, (now - start) / (end - start)));
  const x = 100 - 84 * Math.cos(Math.PI * done);
  const y = 104 - 84 * Math.sin(Math.PI * done);
  const hourAt = (time: number) =>
    new Date(time + offset).toISOString().slice(11, 16);
  // Last of the block, but on tall cards.
  const lastLine =
    text.trim &&
    clsx(
      TRIM_END,
      "[@container(height>=165px)_and_(aspect-ratio<5/2)]:[text-box:normal]",
    );
  const sunTime = clsx(
    SECONDARY,
    "flex-none text-[0.9em] @max-[110px]:hidden",
    lastLine,
  );
  return (
    <div
      class={clsx(
        // --w: width of the arc, the most that leaves room for the lines under it. --e: their height, in em. --g: the least gap.
        "flex size-full flex-col [--base:max(11px,var(--w)/19)] [--e:calc(var(--ts)*(1.3*var(--lh)+0.55))] [--g:0px] [--w:max(60px,min(100cqw,(100cqh-var(--g))/(0.55+var(--e)/19),(100cqh-var(--g)-var(--e)*11px)/0.55))]",
        "[@container(height>=165px)_and_(aspect-ratio<5/2)]:[--e:calc(var(--ts)*(4.94*var(--lh)+3.5))] [@container(height>=165px)_and_(aspect-ratio<5/2)]:[--g:var(--gy,10px)]",
        "[@container(aspect-ratio>=5/2)]:flex-row",
        // In the middle, or at both ends of a tall card, until there is a gap.
        gapX === null ? "items-center" : "[align-items:var(--ax)]",
        gapY === null
          ? "justify-center [@container(height>=165px)_and_(aspect-ratio<5/2)]:justify-between [@container(aspect-ratio>=5/2)]:items-center"
          : "[justify-content:safe_var(--ay)] [@container(aspect-ratio>=5/2)]:[align-items:var(--ay)]",
        "[@container(aspect-ratio>=5/2)]:justify-start",
        // The smallest cards.
        "[@container(height<70px)]:block",
        "gap-x-[var(--gx,2em)] gap-y-(--g)",
        TEXT,
      )}
    >
      <Alone
        temp={current.temp}
        text={text}
        class="[@container(height>=70px)]:hidden"
      />
      <div class="w-(--w) flex-none whitespace-nowrap [@container(height<70px)]:hidden">
        <div class="relative aspect-[200/110]">
          <svg
            class="absolute inset-0 size-full overflow-visible"
            viewBox="0 0 200 110"
            fill="none"
            stroke="currentColor"
            stroke-width="8"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d={ARC} class="opacity-(--soft)" />
            <path
              d={ARC}
              class="card-accent"
              pathLength={100}
              stroke-dasharray={`${done * 100} 200`}
            />
          </svg>
          <div class="absolute inset-x-0 bottom-[0.3em] flex flex-col items-center gap-[0.35em]">
            <div class="card-accent text-[length:calc(var(--w)*min(0.2,0.175*var(--ts)))] leading-none tabular-nums">
              {degrees(current.temp)}
            </div>
            <div class="text-[length:max(10px,min(1em,var(--w)*0.09))] leading-[calc(1.2*var(--lh))] @max-[150px]:hidden [@container(height<100px)]:hidden">
              {name}
            </div>
          </div>
          <div
            class="absolute size-[calc(var(--w)*0.25)] -translate-1/2"
            style={{ left: `${x / 2}%`, top: `${y / 1.1}%` }}
          >
            <SkyIcon
              class="size-full"
              sky={sky}
              name={name}
              day={current.day}
              light={light}
            />
          </div>
        </div>
        <div class="mt-[0.55em] flex items-baseline justify-between gap-[0.8em] tabular-nums @max-[110px]:justify-center">
          <span class={sunTime}>{hourAt(start)}</span>
          <span
            class={clsx(ONE_LINE, "min-w-0", lastLine)}
            style={bold(text)}
            title={place.fullName}
          >
            {place.name}
          </span>
          <span class={sunTime}>{hourAt(end)}</span>
        </div>
        {today && (
          <div
            class={clsx(
              SECONDARY,
              "mt-[0.25em] hidden text-center text-[0.9em] tabular-nums [@container(height>=165px)_and_(aspect-ratio<5/2)]:block",
              text.trim && TRIM_END,
            )}
          >
            {range(today)}
          </div>
        )}
      </div>
      <Hours moments={moments} hourAt={hourAt} light={light} text={text} />
    </div>
  );
}

interface HoursProps {
  moments: Moment[];
  hourAt: (time: number) => string;
  light: boolean;
  text: Style["text"];
}

/** The hours ahead, as many as there is room for. */
const Hours = ({ moments, hourAt, light, text }: HoursProps) => (
  <div class="@container hidden w-full flex-none [@container(height>=165px)_and_(aspect-ratio<5/2)]:block [@container(height>=70px)_and_(aspect-ratio>=5/2)]:block [@container(aspect-ratio>=5/2)]:w-0 [@container(aspect-ratio>=5/2)]:flex-1">
    {/* As far apart as they can be until there is a gap, which shrinks when there is no room for it. */}
    <div class="flex [justify-content:var(--ax)] text-center tabular-nums">
      {moments.map((m, i) => (
        <Fragment key={m.time}>
          {i > 0 && <span class={clsx("basis-[var(--gx,100%)]", COLUMNS[i])} />}
          <div class={clsx("flex flex-none flex-col items-center", COLUMNS[i])}>
            <div
              class={clsx(
                SECONDARY,
                "text-[0.9em]",
                text.trim && TRIM_START,
                text.trim && text.font === LED_FONT && LED_TRIM,
              )}
            >
              {hourAt(m.time)}
            </div>
            <SkyIcon
              class="my-[0.35em] size-[2em]"
              sky={m.sky}
              name={m.name}
              day={m.day}
              light={light}
            />
            <div class={text.trim ? TRIM_END : undefined} style={bold(text)}>
              {degrees(m.temp)}
            </div>
          </div>
        </Fragment>
      ))}
    </div>
  </div>
);
