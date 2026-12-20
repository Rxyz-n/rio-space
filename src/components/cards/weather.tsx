import type { ComponentChildren } from "preact";

import { Separator } from "@/components/ui/separator";
import { useNow } from "@/hooks/use-now";
import { useWeather } from "@/hooks/use-weather";
import { LED_FONT, LIGHT } from "@/model/constants";
import type { CardOf, Style } from "@/model/types";
import type { Day, Moment, Place } from "@/model/weather";
import {
  compass,
  describeSky,
  describeWind,
  HOUR,
  sceneryAt,
  upcoming,
} from "@/model/weather";
import { clsx } from "@/utils";
import { isDark } from "@/utils/style";
import { SkyIcon } from "./sky-icon";
import { LED_TRIM, ONE_LINE, TRIM_END, TRIM_START } from "./styles";
import { WeatherScene } from "./weather-scene";

/** Columns under the line; narrow cards hide the last two. */
const SHOWN = 7;
const MESSAGES = {
  loading: "Loading…",
  missing: "City not found",
  offline: "Can't load the weather",
};

const TEXT =
  "text-[length:calc(var(--base)*var(--ts))] leading-[calc(1.3*var(--lh))]";

/** For what is beside the main text. */
const FAINT = "opacity-(--faint)";

/** For the city and the hours ahead: bold, or as bold as the card when that is more. */
const bold = ({ weight }: Style["text"]) => ({
  fontWeight: Math.max(700, weight),
});

interface Props {
  card: CardOf<"weather">;
}

export function Weather({ card }: Props) {
  const { data, style } = card;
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
  const { gapY, text } = style;
  if (data.look === "scene") {
    // A scene is dark, also on a card made for dark text.
    const readable = (c: string) => (isDark(c) ? LIGHT : c);
    return (
      <>
        <WeatherScene sky={sceneryAt(sky, days, now)} day={current.day} />
        <div
          class={clsx(
            // Beside the sun and the clouds.
            "relative w-full flex-1 pr-[30cqw] [--base:clamp(11px,min(100cqw/17,100cqh/8),26px)] [--big:3.2] [--faint:0.95]",
            TEXT,
          )}
          style={{
            color: readable(text.color),
            "--card-accent": readable(text.accent || text.color),
          }}
        >
          <Now place={place} temp={current.temp} today={today} text={text}>
            {name}
          </Now>
        </div>
      </>
    );
  }
  const light = isDark(text.color);
  return (
    <div
      class={clsx(
        "flex size-full flex-col [--base:max(10px,min(100cqw/23,100cqh/13))] [--big:2.7] [--faint:0.7]",
        gapY === null ? "justify-between" : "[justify-content:var(--ay)]",
        TEXT,
      )}
      style={{ gap: gapY === null ? undefined : `${gapY}px` }}
    >
      <div class="flex flex-none items-start justify-between gap-[0.5em]">
        <Now place={place} temp={current.temp} today={today} text={text}>
          {describeWind(current.wind)}{" "}
          <span class={FAINT}>
            {current.wind} km/h {compass(current.from)}
          </span>
        </Now>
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
        text={text}
      />
    </div>
  );
}

interface NowProps {
  place: Place;
  temp: number;
  today: Day | undefined;
  text: Style["text"];
  /** Under the temperature. */
  children: ComponentChildren;
}

/** The smallest cards only have room for the temperature. */
const ROOMY = "[@container(height<70px)]:hidden";

/** The city and its weather, for both looks. --big: size of the temperature, compared with the text. */
const Now = ({ place, temp, today, text, children }: NowProps) => (
  <div class="min-w-0 text-start whitespace-nowrap">
    <div
      class={clsx(ONE_LINE, ROOMY, text.trim && TRIM_START)}
      style={bold(text)}
      title={place.fullName}
    >
      {place.name}
    </div>
    <div
      class={clsx(
        "card-accent text-[length:max(10px,min(var(--big)*var(--base)*var(--ts),50cqw))] leading-[calc(1.15*var(--lh))]",
        // Alone there.
        text.trim &&
          "[@container(height<70px)]:[text-box:trim-both_cap_alphabetic]",
        text.trim &&
          text.font === LED_FONT &&
          "[@container(height<70px)]:pt-[calc(1em-1cap)]",
      )}
    >
      {degrees(temp)}
      <span class="align-[0.75em] text-[0.45em] opacity-(--faint) @max-[110px]:hidden">
        C
      </span>
    </div>
    <div class={clsx(ONE_LINE, ROOMY, text.trim && !today && TRIM_END)}>
      {children}
    </div>
    {today && (
      <div class={clsx(ONE_LINE, ROOMY, text.trim && TRIM_END)}>
        <span class={FAINT}>High </span>
        {degrees(today.high)}
        {"\u2002"}
        <span class={FAINT}>Low </span>
        {degrees(today.low)}
      </div>
    )}
  </div>
);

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
  text: Style["text"];
}

/** Hidden when the card is too small for it. Trimmed on the outside only: the room between the lines stays. */
const Forecast = ({ moments, offset, light, text }: ForecastProps) => (
  <div class="flex-none @max-[190px]:hidden [@container(height<125px)]:hidden">
    {/* In the text color, to suit any card. */}
    <Separator class="mb-[0.5em] bg-current/20" />
    <div class="flex justify-between text-center tabular-nums @max-[235px]:[&>:nth-child(n+6)]:hidden">
      {moments.map((m) => (
        <div key={m.time} class="flex flex-col items-center">
          <div
            class={clsx(
              FAINT,
              text.trim && TRIM_START,
              text.trim && text.font === LED_FONT && LED_TRIM,
            )}
          >
            {new Date(m.time + offset).toISOString().slice(11, 16)}
          </div>
          <SkyIcon
            class="my-[0.15em] size-[1.7em]"
            sky={m.sky}
            name={m.name}
            day={m.day}
            light={light}
          />
          <div class={text.trim ? TRIM_END : undefined} style={bold(text)}>
            {degrees(m.temp)}
          </div>
        </div>
      ))}
    </div>
  </div>
);
