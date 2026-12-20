import type { ComponentChildren } from "preact";

import { Icon } from "@/components/ui/icon";
import { useFocus } from "@/hooks/use-focus";
import { LED_FONT } from "@/model/constants";
import {
  columnsOf,
  isFocus,
  leftText,
  nameOf,
  roundOf,
  timeText,
} from "@/model/focus";
import type { CardData } from "@/model/types";
import { clamp, clsx } from "@/utils";

/** The card's accent color; until one is chosen, blue mixed with the text color, to stand out on light and dark cards. */
const ACCENT =
  "text-[color:var(--card-accent,color-mix(in_oklab,var(--color-accent)_var(--tint),currentcolor))]";
const BUTTON =
  "flex-none cursor-pointer place-items-center rounded-[0.5em] border-0 bg-current/12 p-0 hover:bg-current/22 active:bg-current/30 focus-visible:outline-2 focus-visible:outline-current [&>svg]:size-[1.07em]";
const SQUARE = "size-[max(24px,2.1em)]";
/** The row of buttons, for cards with room for it; the others have a small button at the top. */
const ROOMY =
  "[@container(width<11em)]:hidden [@container(height<10em)]:hidden";
const TIGHT =
  "[@container(width>=11em)_and_(height>=10em)]:hidden [@container(height<5.4em)_and_(width<5.5em)]:hidden";
/** As large as it fits. The shortest cards have everything on one line. */
const LARGE =
  "my-auto [@container(height<5.4em)]:flex-1 text-[length:calc(min(100cqw/var(--w),44cqh)*var(--ts))] [@container(height<5.4em)]:text-[length:calc(min((100cqw-2.7em)/var(--w),85cqh)*var(--ts))] [@container(height<5.4em)_and_(width<5.5em)]:text-[length:calc(min(100cqw/var(--w),85cqh)*var(--ts))]";

interface Props {
  /** The card's id: each one has its own timer. */
  id: string;
  data: CardData["focus"];
  /** The card's font. */
  font: string;
}

export function Focus({ id, data, font }: Props) {
  const { look } = data;
  const timer = useFocus(id, data);
  const { step, running, started, length, left } = timer;
  const done = clamp(1 - left / length, 0, 1);
  // Not dimmed over water, where it would be too faint to read.
  const dim = look !== "water" && "opacity-70";
  const time = (
    <div
      class={clsx(
        "leading-none whitespace-nowrap tabular-nums",
        look === "minutes"
          ? "text-[1.75em] font-semibold [@container(width<11em)]:text-[length:min(1.4em,100cqw/var(--w))] [@container(height<10em)]:text-[length:min(1.4em,100cqw/var(--w))]"
          : LARGE,
      )}
      role="timer"
      // Estimated width in em, so the time always fits the card.
      style={{
        "--w": font === LED_FONT ? 3.6 : look === "minutes" ? 3.3 : 3.05,
      }}
    >
      {leftText(left)}
    </div>
  );
  const buttons = (
    <>
      <Toggle running={running} onClick={timer.toggle}>
        <span
          class={clsx(
            look === "minutes" && "[@container(width<15.5em)]:hidden",
          )}
        >
          {running ? "Pause" : "Start"}
        </span>
      </Toggle>
      <button
        type="button"
        class={clsx(BUTTON, SQUARE, ROOMY, "grid")}
        title={isFocus(step) ? "Skip to the break" : "Skip the break"}
        aria-label={isFocus(step) ? "Skip to the break" : "Skip the break"}
        onClick={timer.skip}
      >
        <Icon name="skip" />
      </button>
    </>
  );
  return (
    // A container of its own, so that sizes in em follow the card's text size.
    <div class="size-full text-[length:calc(15px*var(--ts))] leading-[calc(1.35*var(--lh))] [container-type:size]">
      {look === "water" && <Water level={done} still={!running} />}
      <div class="relative flex size-full flex-col [@container(height<5.4em)]:flex-row [@container(height<5.4em)]:items-center [@container(height<5.4em)]:gap-[0.6em]">
        <div class="flex min-h-[max(24px,1.6em)] flex-none items-center gap-[0.6em] [@container(height<5.4em)]:contents">
          <span class="min-w-0 flex-1 truncate text-start font-semibold [@container(width<5em)]:sr-only [@container(height<5.4em)]:sr-only">
            {nameOf(step, data.rounds)}
          </span>
          <span class={clsx("whitespace-nowrap tabular-nums", dim, ROOMY)}>
            {roundOf(step)} of {data.rounds}
          </span>
          <Toggle mini running={running} onClick={timer.toggle} />
        </div>
        {look === "minutes" ? (
          <>
            <Blocks length={length} spent={length - left} />
            <div class="flex flex-none items-center gap-[0.4em] [@container(height<5.4em)]:-order-1">
              <div class="mr-auto">{time}</div>
              {buttons}
            </div>
          </>
        ) : (
          <>
            {time}
            {look === "digits" && (
              <div
                class="h-[4px] flex-none overflow-hidden rounded-full bg-current/16 [@container(height<5.4em)]:hidden"
                aria-hidden="true"
              >
                <div
                  class={clsx("h-full rounded-[inherit] bg-current", ACCENT)}
                  style={{ width: `${done * 100}%` }}
                />
              </div>
            )}
            <div
              class={clsx(
                "mt-[0.95em] flex flex-none items-center gap-[0.4em]",
                ROOMY,
              )}
            >
              {buttons}
              <span
                class={clsx(
                  "ml-auto text-[0.87em] whitespace-nowrap tabular-nums [@container(width<15.5em)]:hidden",
                  dim,
                )}
              >
                {running
                  ? `until ${timeText(timer.end)}`
                  : started
                    ? "paused"
                    : ""}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

interface ToggleProps {
  running: boolean;
  /** The one at the top of small cards, with only the icon. */
  mini?: boolean;
  onClick: () => void;
  children?: ComponentChildren;
}

const Toggle = ({ running, mini, onClick, children }: ToggleProps) => {
  const label = running ? "Pause" : "Start";
  return (
    <button
      type="button"
      class={clsx(
        BUTTON,
        mini
          ? clsx("grid [@container(height<5.4em)]:order-last", SQUARE, TIGHT)
          : clsx(
              "flex h-[max(24px,2.1em)] min-w-[max(24px,2.1em)] items-center justify-center gap-[0.45em] px-[0.5em] font-semibold [@container(width>=15.5em)]:px-[0.85em]",
              ROOMY,
            ),
      )}
      title={label}
      aria-label={label}
      onClick={onClick}
    >
      <Icon name={running ? "pause" : "play"} />
      {children}
    </button>
  );
};

interface BlocksProps {
  /** Both in ms. */
  length: number;
  spent: number;
}

/** One block for each minute, filling up one by one. Hidden from screen readers: the time says the same. */
function Blocks({ length, spent }: BlocksProps) {
  const minutes = Math.round(length / 60_000);
  return (
    <div
      class="my-[0.6em] grid min-h-0 flex-1 auto-rows-fr gap-[clamp(2px,1.6cqh,4px)] [@container(height<5.4em)]:my-0 [@container(height<5.4em)]:h-full [@container(height<5.4em)_and_(width<11em)]:hidden"
      style={{ gridTemplateColumns: `repeat(${columnsOf(minutes)}, 1fr)` }}
      aria-hidden="true"
    >
      {Array.from({ length: minutes }, (_, i) => (
        <span
          key={i}
          class="overflow-hidden rounded-[min(4px,1.6cqh)] bg-current/16"
        >
          <span
            class={clsx("block h-full bg-current", ACCENT)}
            style={{ width: `${clamp(spent / 60_000 - i, 0, 1) * 100}%` }}
          />
        </span>
      ))}
    </div>
  );
}

interface WaterProps {
  /** From 0 to 1. */
  level: number;
  /** The waves settle. */
  still: boolean;
}

/** Fills the whole card, padding included, from the bottom up. */
const Water = ({ level, still }: WaterProps) => (
  <div
    class={clsx(
      "pointer-events-none absolute inset-[calc(-1*var(--pt))_calc(-1*var(--pr))_calc(-1*var(--pb))_calc(-1*var(--pl))] overflow-clip",
      ACCENT,
    )}
    aria-hidden="true"
  >
    <div
      class={clsx("water absolute inset-0", still && "still")}
      style={{ "--level": level }}
    >
      {/* Two layers, so that the waves never look the same. Fainter on light cards, where --tint is lower. */}
      <div class="wave opacity-[calc(var(--tint)*0.1+8%)] [--time:11s] [--wave:290px]" />
      <div class="wave opacity-[calc(var(--tint)*0.12+10%)] [--time:7s] [--wave:210px]" />
    </div>
  </div>
);
