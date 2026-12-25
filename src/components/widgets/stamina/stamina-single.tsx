import { TitleRow } from "@/components/shared/list-parts";
import { ONE_LINE, TEXT, TRIM, TRIMMED } from "@/components/shared/styles";
import { useSize } from "@/hooks/use-size";
import { LED_FONT } from "@/model/constants";
import { clsx } from "@/utils";
import { amountAt, staminaName } from "./model";
import { StaminaArt } from "./stamina-art";
import type { GameProps } from "./stamina-parts";
import {
  Amount,
  Column,
  emOf,
  FullTime,
  FullTimes,
  Most,
} from "./stamina-parts";

/** One game, its picture as large as the card lets it. */
export function StaminaSingle({ card, game, now }: GameProps) {
  const { ref, size } = useSize();
  return (
    <div ref={ref} class={clsx("size-full", TEXT)}>
      {size && (
        <Sized
          card={card}
          game={game}
          now={now}
          w={size.w / emOf(card.style)}
          h={size.h / emOf(card.style)}
        />
      )}
    </div>
  );
}

/** Where the layout changes, in the size of the text: shorter cards have everything on one line, narrower ones the picture on top, and lower ones the words beside it. */
const LINE_H = 4.6;
const NARROW_W = 10;
const LOW_H = 11;

interface SizedProps extends GameProps {
  /** Room in the card, in the size of its text. */
  w: number;
  h: number;
}

function Sized({ card, game, now, w, h }: SizedProps) {
  const { showTitle } = card.data;
  const { trim } = card.style.text;
  const amount = amountAt(game, now);
  const art = (size: string) => (
    <StaminaArt shape={game.shape} level={amount / game.max} class={size} />
  );
  /** Its width is estimated, so that it always fits. */
  const digits =
    Math.max(3, `${amount}`.length) *
    (card.style.text.font === LED_FONT ? 0.85 : 0.62);
  // On one line, text is always cut to its letters, to be centered by them.
  const cut = h < LINE_H ? TRIM : TRIMMED;
  const number = (size: string, most?: boolean) => (
    <div
      // Its own size, which it is trimmed to.
      class={clsx("leading-none whitespace-nowrap tabular-nums", size)}
      style={{
        "--w": digits,
        fontWeight: Math.max(700, card.style.text.weight),
      }}
    >
      <Amount card={card.id} game={game} now={now} />
      {most && (
        <Most
          game={game}
          class="ml-[0.1em] text-[length:calc(13px*var(--ts))]"
        />
      )}
    </div>
  );
  const name = showTitle && (
    <div
      class={clsx("max-w-full text-[0.87em] font-bold", ONE_LINE, cut)}
      title={staminaName(game)}
    >
      {staminaName(game)}
    </div>
  );
  const time = (
    <FullTime game={game} now={now} class={clsx("text-[0.87em]", cut)} />
  );

  // Everything on one line.
  if (h < LINE_H)
    return (
      <div class="flex h-full items-center gap-[var(--gx,0.8em)]">
        {w >= 5 && art("h-full max-w-[30cqw] flex-none")}
        {w >= 24 && name}
        {number(
          clsx("text-[length:min(1.9em,60cqh,70cqw/var(--w))]", cut),
          w >= 9,
        )}
        {w >= 14 && <div class="ml-auto min-w-0">{time}</div>}
      </div>
    );
  if (w < NARROW_W)
    return (
      <div
        class={clsx(
          "flex h-full flex-col items-center text-center",
          trim ? "gap-[var(--gy,0.73em)]" : "gap-[var(--gy,0.4em)]",
        )}
      >
        {h >= 13 && name}
        {art("min-h-0 w-full flex-1")}
        {number(clsx("text-[length:min(2em,100cqw/var(--w))]", cut))}
        {h >= 8 && w >= 5.8 && time}
      </div>
    );
  if (h < LOW_H)
    return (
      <div class="flex h-full items-center gap-[var(--gx,0.8em)]">
        {art("h-full max-w-[min(46cqw,100cqw-7.2em)] flex-none")}
        <div
          class={clsx(
            "flex min-w-0 flex-1 flex-col",
            // As far apart either way: untrimmed lines have room of their own.
            trim ? "gap-[var(--gy,0.73em)]" : "gap-[var(--gy,0px)]",
          )}
        >
          {name}
          {number(
            clsx(
              "text-[length:min(30cqh*var(--ts),(max(54cqw-0.8em,6.4em)-2.4em)/var(--w))]",
              cut,
              // Digits have less room below than above.
              !trim && "pb-[0.08em]",
            ),
            true,
          )}
          {w < 20 ? (
            time
          ) : (
            <FullTimes game={game} now={now} class="text-[0.87em]" />
          )}
        </div>
      </div>
    );
  return (
    <Column>
      {showTitle && (
        <TitleRow icon="crystal">
          <span
            class={clsx("min-w-0 flex-1", ONE_LINE, TRIMMED)}
            title={staminaName(game)}
          >
            {staminaName(game)}
          </span>
        </TitleRow>
      )}
      <div class="min-h-0 flex-1 [container-type:size]">
        <div class="flex h-full items-center [justify-content:var(--ax)] gap-[var(--gx,0.8em)]">
          {art("h-full max-w-[54cqw] flex-none")}
          <div class="flex flex-col items-start gap-[0.75em]">
            {number(
              clsx(
                "text-[length:min(33cqh*var(--ts),(46cqw-0.8em)/var(--w))]",
                TRIM,
              ),
            )}
            <Most game={game} class={clsx("text-[0.93em]", TRIM)} />
          </div>
        </div>
      </div>
      <FullTimes game={game} now={now} class="flex-none text-[0.93em]" />
    </Column>
  );
}
