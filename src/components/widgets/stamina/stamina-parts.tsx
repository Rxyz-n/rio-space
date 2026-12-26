import type { ComponentChildren } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";

import { ONE_LINE, SECONDARY, TEXT, TRIMMED } from "@/components/shared/styles";
import type { CardOf, StaminaGame, Style } from "@/model/types";
import { writeData } from "@/store/actions";
import { clsx } from "@/utils";
import {
  amountAt,
  lengthText,
  MAX_TYPED,
  refillOf,
  staminaName,
  withTyped,
} from "./model";

// Shared by the looks of the Stamina widget.

export interface GameProps {
  card: CardOf<"stamina">;
  game: StaminaGame;
  now: number;
}

/** Size of the widget's text, in px. */
export const emOf = ({ text }: Style) => (15 * text.size) / 100;

export const Column = ({ children }: { children: ComponentChildren }) => (
  <div class={clsx("flex size-full flex-col gap-[var(--gy,0.7em)]", TEXT)}>
    {children}
  </div>
);

interface AmountProps {
  /** The card's id. */
  card: string;
  game: StaminaGame;
  now: number;
}

/** How much there is now. The number itself is typed over, so nothing moves when it is pressed. Enter or a click outside saves, Esc cancels. */
export function Amount({ card, game, now }: AmountProps) {
  const field = useRef<HTMLSpanElement>(null);
  /** It just got the focus: this press selects it all, the next ones place the caret. */
  const entered = useRef(false);
  /** The number when it got the focus. */
  const before = useRef("");
  const text = `${amountAt(game, now)}`;

  // Written by hand: what is being typed must stay when a point is added.
  useLayoutEffect(() => {
    const el = field.current!;
    if (document.activeElement !== el) el.textContent = text;
  }, [text]);

  const selectAll = () => getSelection()!.selectAllChildren(field.current!);
  const save = (typed: string) => {
    const at = Date.now();
    if (withTyped(game, typed, at))
      writeData("stamina", card, ({ games }) => ({
        games: games.map((g) =>
          g.id === game.id ? (withTyped(g, typed, at) ?? g) : g,
        ),
      }));
  };
  return (
    // biome-ignore lint/a11y/useSemanticElements: an input doesn't take the width of its text
    <span
      ref={field}
      class="inline-block cursor-text rounded-[4px] leading-none whitespace-pre caret-(--card-accent) outline-none select-text selection:bg-transparent hover:bg-(--card-accent)/(--soft) focus:rounded-b-none focus:bg-(--card-accent)/(--hover) focus:shadow-[0_2px_var(--card-accent)]"
      contentEditable="plaintext-only"
      role="textbox"
      tabIndex={0}
      inputMode="numeric"
      aria-label={`${staminaName(game)} now`}
      title="Type the number in the game, or -40 for what you spent"
      spellcheck={false}
      onFocus={(e) => {
        entered.current = true;
        before.current = e.currentTarget.textContent;
        selectAll();
      }}
      onClick={() => {
        if (entered.current) selectAll();
        entered.current = false;
      }}
      onBeforeInput={(e) => {
        const added = e.data ?? e.dataTransfer?.getData("text/plain") ?? "";
        const kept =
          e.currentTarget.textContent.length - `${getSelection()}`.length;
        if (added && kept + added.length > MAX_TYPED) e.preventDefault();
      }}
      onKeyDown={(e) => {
        if (e.isComposing || (e.key !== "Enter" && e.key !== "Escape")) return;
        e.preventDefault();
        if (e.key === "Escape") e.currentTarget.textContent = before.current;
        e.currentTarget.blur();
      }}
      onBlur={(e) => {
        const typed = e.currentTarget.textContent;
        getSelection()!.removeAllRanges();
        // Shows the new number once it is saved.
        e.currentTarget.textContent = text;
        if (typed !== before.current) save(typed);
      }}
    />
  );
}

interface MostProps {
  game: StaminaGame;
  class?: string;
}

/** The most it refills to, after the number: "/200". */
export const Most = ({ game, class: extra }: MostProps) => (
  <span class={clsx("font-normal", SECONDARY, extra)}>/{game.max}</span>
);

interface TimeProps extends MostProps {
  now: number;
}

/** When it is full, on one line: "Full at 23:52". */
export function FullTime({ game, now, class: extra }: TimeProps) {
  const { full, time } = refillOf(game, now);
  // Another day has its name instead: "Full Sat 10:02".
  const words = time.includes(" ") ? "Full " : "Full at ";
  return (
    <div class={clsx("font-semibold tabular-nums", ONE_LINE, extra)}>
      {full ? (
        "Full now"
      ) : (
        <>
          <Quiet>{words}</Quiet>
          {time}
        </>
      )}
    </div>
  );
}

/** How long until it is full, and when; or how long it has been. */
export function FullTimes({ game, now, class: extra }: TimeProps) {
  const { full, minutes, time } = refillOf(game, now);
  return (
    <div
      class={clsx(
        "flex justify-between gap-[0.6em] font-semibold tabular-nums",
        extra,
      )}
    >
      <span class={clsx(ONE_LINE, TRIMMED)}>
        {!minutes ? (
          "Full now"
        ) : (
          <>
            <Quiet>{full ? "Full for " : "Full in "}</Quiet>
            {lengthText(minutes)}
          </>
        )}
      </span>
      <span class={clsx("whitespace-nowrap", TRIMMED)}>{time}</span>
    </div>
  );
}

const Quiet = ({ children }: { children: string }) => (
  <span class={clsx("font-normal", SECONDARY)}>{children}</span>
);
