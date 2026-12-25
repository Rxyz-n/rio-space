import { ScrollList } from "@/components/shared/list-parts";
import { ONE_LINE, TRIMMED } from "@/components/shared/styles";
import { useSize } from "@/hooks/use-size";
import { clamp, clsx } from "@/utils";
import { amountAt, gameName } from "./model";
import { StaminaArt } from "./stamina-art";
import type { GameProps } from "./stamina-parts";
import { Amount, emOf, FullTime, Most } from "./stamina-parts";

/** Between the games while the gap is automatic, px. */
const GAP = 8;
/** Narrowest and shortest column of a game, in the size of the text. */
const COLUMN = { w: 6.4, h: 10 };
/** Narrowest rows: side by side, with words, and with the most after the number. */
const ROW = 13;
const WORDS_W = 8.5;
const MOST_W = 15;

/** Every game on a tile of its own: side by side if they fit, or else in rows. */
export function StaminaList({ card, now }: Omit<GameProps, "game">) {
  const { ref, size } = useSize();
  const { games } = card.data;
  const { gapX, gapY } = card.style;
  const em = emOf(card.style);
  const [x, y] = [gapX ?? GAP, gapY ?? GAP];
  const widthOf = (cols: number) => (size!.w - (cols - 1) * x) / cols / em;
  const across =
    !!size && size.h >= COLUMN.h * em && widthOf(games.length) >= COLUMN.w;
  const cols =
    !size || across
      ? games.length
      : clamp(Math.floor((size.w + x) / (ROW * em + x)), 1, games.length);
  return (
    <div ref={ref} class="min-h-0 flex-1">
      {size && (
        <ScrollList
          class={clsx(
            "grid h-full",
            across ? "auto-rows-fr" : "auto-rows-[minmax(2.75em,1fr)]",
          )}
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gap: `${y}px ${x}px`,
          }}
        >
          {games.map((game) => (
            <Tile
              key={game.id}
              card={card}
              game={game}
              now={now}
              across={across}
              w={widthOf(cols)}
            />
          ))}
        </ScrollList>
      )}
    </div>
  );
}

interface TileProps extends GameProps {
  across: boolean;
  /** Its width in the size of the text. */
  w: number;
}

function Tile({ card, game, now, across, w }: TileProps) {
  const { trim } = card.style.text;
  const level = amountAt(game, now) / game.max;
  /** Only has room for the picture and the number. */
  const tight = !across && w < WORDS_W;
  const art = (size: string) => (
    <StaminaArt shape={game.shape} level={level} class={size} />
  );
  const name = (
    <div
      class={clsx(
        "max-w-full font-semibold",
        across && "text-[0.87em]",
        ONE_LINE,
        TRIMMED,
      )}
      title={gameName(game)}
    >
      {gameName(game)}
    </div>
  );
  const amount = <Amount card={card.id} game={game} now={now} />;
  return (
    <li
      class={clsx(
        "flex min-h-0 items-center rounded-[0.65em]",
        across
          ? clsx("flex-col px-[0.4em] py-[0.67em]", trim && "gap-[0.6em]")
          : tight
            ? "gap-[0.3em] px-[0.35em]"
            : "gap-[0.65em] pr-[0.75em] pl-[0.55em]",
        level >= 1
          ? "bg-(--card-accent)/(--hover)"
          : "bg-(--card-accent)/(--faint)",
      )}
    >
      {across ? (
        <>
          {name}
          {art(clsx("min-h-0 w-full flex-1", !trim && "my-[0.55em]"))}
          <div
            class={clsx(
              "text-[1.87em] leading-[1.1] font-bold tabular-nums",
              TRIMMED,
            )}
          >
            {amount}
          </div>
          <FullTime
            game={game}
            now={now}
            class={clsx("max-w-full text-[0.87em]", TRIMMED)}
          />
        </>
      ) : (
        <>
          {art(
            clsx(
              "h-4/5 max-h-[3.2em] flex-none",
              tight ? "w-[1.7em]" : "w-[2.2em]",
            ),
          )}
          <div
            class={clsx(
              tight ? "sr-only" : "flex min-w-0 flex-1 flex-col",
              trim && "gap-[0.6em]",
            )}
          >
            {name}
            <FullTime
              game={game}
              now={now}
              class={clsx("text-[0.87em]", TRIMMED)}
            />
          </div>
          <div
            class={clsx(
              "ml-auto flex-none leading-none font-bold tabular-nums",
              TRIMMED,
              tight ? "text-[1.5em]" : "text-[1.73em]",
            )}
          >
            {amount}
            {w >= MOST_W && <Most game={game} class="text-[0.46em]" />}
          </div>
        </>
      )}
    </li>
  );
}
