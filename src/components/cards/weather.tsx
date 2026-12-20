import type { ComponentProps } from "preact";
import { Fragment } from "preact";

import { Separator } from "@/components/ui/separator";
import { useNow } from "@/hooks/use-now";
import { useWeather } from "@/hooks/use-weather";
import { LED_FONT } from "@/model/constants";
import { cardLook } from "@/model/parts";
import type { CardOf, PartLook, WeatherPart } from "@/model/types";
import type { Moment } from "@/model/weather";
import {
  compass,
  describeSky,
  describeWind,
  HOUR,
  upcoming,
} from "@/model/weather";
import { clsx } from "@/utils";
import { FLEX, isDark, partCss } from "@/utils/style";
import { Part } from "./part";
import { SkyIcon } from "./sky-icon";
import { LED_TRIM, ONE_LINE } from "./styles";

/** Columns under the line; narrow cards hide the last two. */
const SHOWN = 7;
const MESSAGES = {
  loading: "Loading…",
  missing: "City not found",
  offline: "Can't load the weather",
};

/** Set again on each part, since they can have a text size of their own. */
const TEXT =
  "text-[length:calc(var(--base)*var(--ts))] leading-[calc(1.3*var(--lh))]";

interface Shown {
  visible: boolean;
  look: PartLook;
  /** The color chosen for it, if any. */
  chosen: string | undefined;
  part: Omit<ComponentProps<typeof Part>, "class" | "children">;
}

const partsOf = (card: CardOf<"weather">) =>
  Object.fromEntries(
    card.data.parts.map(({ id, visible, own }): [string, Shown] => {
      const look = { ...cardLook(card, id), ...own };
      const { opacity } = look;
      return [
        id,
        {
          visible,
          look,
          chosen: own.color,
          part: { id, opacity, trim: false, style: partCss(own) },
        },
      ];
    }),
  ) as Record<WeatherPart, Shown>;

/** For the city and the hours ahead: bold, or as bold as their part when that is more. */
const bold = ({ look, part }: Shown) => ({
  ...part.style,
  fontWeight: Math.max(700, look.weight),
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
  const { label, temperature, icon } = partsOf(card);
  const worded = label.visible || temperature.visible;
  if (!worded && !icon.visible) return null;
  // Says nothing without its numbers.
  const today = temperature.visible && days.findLast((d) => d.time <= now);
  const [sky, name] = describeSky(current.code);
  const light = isDark(style.text.color);
  const { gapY } = style;
  // The smallest cards only have room for the temperature, if it shows.
  const roomy = temperature.visible && "[@container(height<70px)]:hidden";
  const ledTrim = temperature.look.trim && temperature.look.font === LED_FONT;
  return (
    <div
      class={clsx(
        "flex size-full flex-col justify-between [--base:max(10px,min(100cqw/23,100cqh/13))]",
        TEXT,
      )}
      style={
        gapY === null
          ? undefined
          : { gap: `${gapY}px`, justifyContent: FLEX[style.text.valign] }
      }
    >
      <div class="flex flex-none items-start justify-between gap-[0.5em]">
        {worded && (
          <div class="min-w-0 text-start whitespace-nowrap">
            {label.visible && (
              <Part
                {...label.part}
                trim={label.look.trim && "start"}
                class={clsx(TEXT, roomy)}
                style={bold(label)}
              >
                <div class={ONE_LINE} title={place.fullName}>
                  {place.name}
                </div>
              </Part>
            )}
            {temperature.visible && (
              <Part
                {...temperature.part}
                trim={
                  temperature.look.trim && !label.visible && (!today || "start")
                }
                class={clsx(
                  "card-accent text-[length:max(10px,min(2.7*var(--base)*var(--ts),50cqw))] leading-[calc(1.15*var(--lh))]",
                  // Alone there.
                  temperature.look.trim &&
                    "[@container(height<70px)]:[text-box:trim-both_cap_alphabetic]",
                  ledTrim &&
                    (label.visible
                      ? "[@container(height<70px)]:pt-[calc(1em-1cap)]"
                      : LED_TRIM),
                )}
              >
                {degrees(current.temp)}
                <span class="align-[0.75em] text-[0.45em] opacity-70 @max-[110px]:hidden">
                  C
                </span>
              </Part>
            )}
            {label.visible && (
              <Part
                {...label.part}
                trim={label.look.trim && !today && "end"}
                class={clsx(TEXT, roomy)}
              >
                <div class={ONE_LINE}>
                  {describeWind(current.wind)}{" "}
                  <span class="opacity-70">
                    {current.wind} km/h {compass(current.from)}
                  </span>
                </div>
              </Part>
            )}
            {today && (
              <div
                class={clsx(
                  // As high as the parts in it. With room at the sides for their outline.
                  "-mx-1 px-1 leading-[0]",
                  ONE_LINE,
                  roomy,
                  temperature.look.trim && "[text-box:trim-end_cap_alphabetic]",
                )}
              >
                {[
                  { word: "High ", temp: today.high },
                  { word: "Low ", temp: today.low },
                ].map(({ word, temp }, i) => (
                  <Fragment key={word}>
                    {/* Apart from the parts, so that neither is wider than its text. */}
                    {i > 0 && "\u2002"}
                    {label.visible && (
                      <Part {...label.part} inline class={TEXT}>
                        <span class="opacity-70">{word}</span>
                      </Part>
                    )}
                    <Part {...temperature.part} inline class={TEXT}>
                      {degrees(temp)}
                    </Part>
                  </Fragment>
                ))}
              </div>
            )}
          </div>
        )}
        {icon.visible && (
          <Part
            {...icon.part}
            class={clsx("flex-none", TEXT, worded && "@max-[110px]:hidden")}
          >
            <SkyIcon
              class="size-[min(4.5em,100cqh)]"
              sky={sky}
              name={name}
              day={current.day}
              light={light}
              color={icon.chosen}
            />
          </Part>
        )}
      </div>
      {(temperature.visible || icon.visible) && (
        <Forecast
          moments={upcoming(hours, days, now).slice(0, SHOWN)}
          offset={offset}
          light={light}
          label={label}
          temperature={temperature}
          icon={icon}
        />
      )}
    </div>
  );
}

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

interface ForecastProps extends Record<WeatherPart, Shown> {
  moments: Moment[];
  /** The place's time zone: ms ahead of UTC. */
  offset: number;
  light: boolean;
}

/** Hidden when the card is too small for it. */
const Forecast = ({
  moments,
  offset,
  light,
  label,
  temperature,
  icon,
}: ForecastProps) => {
  // Cut on the outside only: the room between the lines stays.
  const alone = !label.visible && !icon.visible;
  const { trim, font } = temperature.look;
  return (
    <div class="flex-none @max-[190px]:hidden [@container(height<125px)]:hidden">
      {/* In the text color, to suit any card. */}
      <Separator class="mb-[0.5em] bg-current/20" />
      <div class="flex justify-between text-center tabular-nums @max-[235px]:[&>:nth-child(n+6)]:hidden">
        {moments.map((m) => (
          <div key={m.time} class="flex flex-col items-center">
            {label.visible && (
              <Part
                {...label.part}
                trim={label.look.trim && "start"}
                class={clsx(
                  TEXT,
                  label.look.trim && label.look.font === LED_FONT && LED_TRIM,
                )}
              >
                <div class="opacity-70">
                  {new Date(m.time + offset).toISOString().slice(11, 16)}
                </div>
              </Part>
            )}
            {icon.visible && (
              <Part {...icon.part} class={clsx("my-[0.15em]", TEXT)}>
                <SkyIcon
                  class="size-[1.7em]"
                  sky={m.sky}
                  name={m.name}
                  day={m.day}
                  light={light}
                  color={icon.chosen}
                />
              </Part>
            )}
            {temperature.visible && (
              <Part
                {...temperature.part}
                trim={trim && (alone || "end")}
                class={clsx(
                  TEXT,
                  trim && alone && font === LED_FONT && LED_TRIM,
                )}
                style={bold(temperature)}
              >
                {degrees(m.temp)}
              </Part>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
