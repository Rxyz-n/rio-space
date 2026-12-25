import type { ComponentChildren } from "preact";

import { CardIconButton } from "@/components/shared/message";
import {
  LED_TRIM,
  ONE_LINE,
  SECONDARY,
  TEXT,
  TRIM,
  WHOLE_CARD,
} from "@/components/shared/styles";
import { Icon } from "@/components/ui/icon";
import { useFocus } from "@/hooks/use-focus";
import { LED_FONT } from "@/model/constants";
import type { CardOf } from "@/model/types";
import { clamp, clsx, timeText } from "@/utils";
import { columnsOf, isFocus, leftText, nameOf, roundOf } from "./model";

/** In the color of the step: see Focus. */
const ICON_BUTTON =
  "flex-none cursor-pointer place-items-center rounded-[0.5em] border-0 bg-(--step)/(--soft) p-0 hover:bg-(--step)/(--hover) active:bg-(--step)/(--press) focus-visible:outline-2 focus-visible:outline-current [&>svg]:size-[1.07em]";
const SQUARE = "size-[max(24px,2.1em)]";
/** The row of buttons, for cards with room for it; the others have a small button at the top. */
const ROOMY =
  "[@container(width<11em)]:hidden [@container(height<10em)]:hidden";
const TIGHT =
  "[@container(width>=11em)_and_(height>=10em)]:hidden [@container(height<5.4em)_and_(width<5.5em)]:hidden";
/** As large as it fits, with room for what is above and below. The shortest cards have everything on one line; --side is the room for the rest of it. */
const LARGE =
  "text-[length:min(100cqw/var(--w)*var(--ts),50cqh*var(--ts),100cqh-5.8em-3*var(--gy,0px))] [@container(width<11em)]:text-[length:calc(min(100cqw/var(--w),44cqh)*var(--ts))] [@container(height<10em)]:text-[length:calc(min(100cqw/var(--w),44cqh)*var(--ts))] [@container(height<5.4em)]:text-[length:calc(min((100cqw-var(--side,2.7em))/var(--w),85cqh)*var(--ts))] [@container(height<5.4em)_and_(width<5.5em)]:text-[length:calc(min(100cqw/var(--w),85cqh)*var(--ts))]";
/** Leaves room for the bar on the shortest cards, if they are wide. */
const BESIDE_BAR =
  "[@container(height<5.4em)_and_(width<15em)]:flex-1 [@container(height<5.4em)_and_(width>=15em)]:[--side:8.7em]";

interface Props {
  card: CardOf<"focus">;
}

export function Focus({ card }: Props) {
  const { data, style } = card;
  const { look } = data;
  const { font, trim } = style.text;
  /** Everything is kept together by the card's gap. Otherwise the time is in the middle of the room left. */
  const together = style.gapY !== null;
  // Each card has its own timer.
  const timer = useFocus(card.id, data);
  const { step, running, started, length, left } = timer;
  const done = clamp(1 - left / length, 0, 1);
  // Not dimmed over water, where it would be too faint to read.
  const dim = look !== "water" && SECONDARY;
  const time = (
    <div
      class={clsx(
        "leading-none whitespace-nowrap tabular-nums",
        look === "minutes"
          ? "text-[1.75em] font-semibold [@container(width>=18em)_and_(height>=10em)]:text-[2.5em] [@container(width<11em)]:text-[length:min(1.4em,100cqw/var(--w))] [@container(height<10em)]:text-[length:min(1.4em,100cqw/var(--w))]"
          : clsx(
              LARGE,
              look === "digits"
                ? BESIDE_BAR
                : "[@container(height<5.4em)]:flex-1",
              !together && "my-auto",
            ),
        trim && TRIM,
        trim && font === LED_FONT && LED_TRIM,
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
      <CardIconButton
        icon="skip"
        label={isFocus(step) ? "Skip to the break" : "Skip the break"}
        class={clsx(ICON_BUTTON, SQUARE, ROOMY, "grid")}
        onClick={timer.skip}
      />
    </>
  );
  return (
    // A container of its own, so that sizes in em follow the card's text size.
    <div
      class={clsx(
        "flex size-full flex-col [justify-content:safe_var(--ay)] [container-type:size]",
        TEXT,
      )}
      // Breaks have a color of their own.
      style={{
        "--step": isFocus(step) ? "var(--card-accent)" : "var(--positive)",
      }}
    >
      {look === "water" && <Water level={done} still={!running} />}
      <div
        class={clsx(
          "relative flex size-full flex-col gap-y-[var(--gy,0px)] [@container(height<5.4em)]:flex-row [@container(height<5.4em)]:items-center [@container(height<5.4em)]:gap-x-[var(--gx,0.6em)]",
          together &&
            "[@container(height>=5.4em)]:[justify-content:safe_var(--ay)]",
          // One line, placed by the box around it. The blocks are as tall as the card.
          look === "minutes"
            ? "[@container(height<5.4em)_and_(width<11em)]:h-auto"
            : "[@container(height<5.4em)]:h-auto",
        )}
      >
        <div
          class={clsx(
            "flex flex-none items-center gap-[0.6em] [@container(height<5.4em)]:contents",
            !trim && "min-h-[max(24px,1.6em)]",
          )}
        >
          <span
            class={clsx(
              "flex-none text-(--step) [@container(width<5em)]:hidden [@container(height<5.4em)]:hidden [&>svg]:size-[1.2em]",
              // Taller than the trimmed name, but the line stays as tall as the name.
              trim && "-my-[0.25em]",
            )}
          >
            <Icon name={isFocus(step) ? "target" : "cup"} />
          </span>
          <span
            class={clsx(
              "min-w-0 text-start font-semibold [@container(width<5em)]:sr-only [@container(height<5.4em)]:sr-only",
              ONE_LINE,
              trim && TRIM,
            )}
          >
            {nameOf(step, data.rounds)}
          </span>
          <Rounds step={step} rounds={data.rounds} done={done} />
          <Toggle mini running={running} onClick={timer.toggle} />
        </div>
        {look === "minutes" ? (
          <>
            <Blocks length={length} spent={length - left} together={together} />
            {/* The gap leaves room for the buttons. */}
            <div class="flex flex-none items-center gap-[min(var(--gx,0.4em),5cqw)] [@container(height<5.4em)]:-order-1">
              <div class="mr-auto">{time}</div>
              {buttons}
            </div>
          </>
        ) : (
          <>
            {time}
            {look === "digits" && (
              <div
                class="h-[min(12px,10cqh)] flex-none overflow-hidden rounded-full bg-(--step)/(--soft) [@container(height<5.4em)]:h-[min(12px,40cqh)] [@container(height<5.4em)]:flex-1 [@container(height<5.4em)_and_(width<15em)]:hidden"
                aria-hidden="true"
              >
                <div
                  class="h-full rounded-[inherit] bg-(--step)"
                  style={{ width: `${done * 100}%` }}
                />
              </div>
            )}
            <div
              class={clsx(
                "flex flex-none items-center gap-[var(--gx,0.4em)]",
                !together && "mt-[0.95em]",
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

interface RoundsProps {
  step: number;
  rounds: number;
  /** How much of the step is over, from 0 to 1. */
  done: number;
}

/** A dot for each round of focus, the current one longer and filling up. They get narrower where there is little room. */
const Rounds = ({ step, rounds, done }: RoundsProps) => {
  const label = `Round ${roundOf(step)} of ${rounds}`;
  return (
    <span
      class={clsx(
        "ml-auto flex min-w-0 shrink-1000 gap-[min(0.3em,1.5cqw)]",
        ROOMY,
      )}
      role="img"
      aria-label={label}
      title={label}
    >
      {Array.from({ length: rounds }, (_, i) => {
        const current = i * 2 === step;
        return (
          <span
            key={i}
            class={clsx(
              "h-[0.6em] min-w-0 overflow-hidden rounded-full bg-(--card-accent)/(--soft)",
              current ? "w-[1.5em]" : "w-[0.6em]",
            )}
          >
            <span
              class="block h-full bg-(--card-accent)"
              style={{ width: `${(current ? done : +(i * 2 < step)) * 100}%` }}
            />
          </span>
        );
      })}
    </span>
  );
};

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
        ICON_BUTTON,
        mini
          ? clsx(
              "ml-auto grid [@container(height<5.4em)]:order-last",
              SQUARE,
              TIGHT,
            )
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
  /** See Focus. */
  together: boolean;
}

/** One block for each minute, filling up one by one. Hidden from screen readers: the time says the same. */
function Blocks({ length, spent, together }: BlocksProps) {
  const minutes = Math.round(length / 60_000);
  return (
    <div
      class={clsx(
        "grid min-h-0 flex-1 auto-rows-fr gap-[clamp(2px,1.6cqh,4px)] [@container(height<5.4em)]:h-full [@container(height<5.4em)_and_(width<11em)]:hidden",
        !together && "[@container(height>=5.4em)]:my-[0.6em]",
      )}
      style={{ gridTemplateColumns: `repeat(${columnsOf(minutes)}, 1fr)` }}
      aria-hidden="true"
    >
      {Array.from({ length: minutes }, (_, i) => (
        <span
          key={i}
          class="overflow-hidden rounded-[min(4px,1.6cqh)] bg-(--step)/(--soft)"
        >
          <span
            class="block h-full bg-(--step)"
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
    class={clsx("pointer-events-none text-(--step)", WHOLE_CARD)}
    aria-hidden="true"
  >
    <div
      class={clsx("water absolute inset-0", still && "still")}
      style={{ "--level": level }}
    >
      {/* Two layers, so that the waves never look the same. */}
      <div class="wave opacity-(--soft) [--time:11s] [--wave:290px]" />
      <div class="wave opacity-(--soft) [--time:7s] [--wave:210px]" />
    </div>
  </div>
);
