import type { ComponentChildren } from "preact";
import { useState } from "preact/hooks";

import { Icon } from "@/components/ui/icon";
import { useDownload } from "@/hooks/use-download";
import { useImageFailed } from "@/hooks/use-image-failed";
import { useNow } from "@/hooks/use-now";
import type { Offer } from "@/model/games";
import { leftText, offers } from "@/model/games";
import { toDay } from "@/model/todo";
import type { CardOf } from "@/model/types";
import { loadGames, savedGames } from "@/services/games";
import { clsx } from "@/utils";
import { ScrollList } from "./list-parts";
import { ACTION, BUTTON, CardIconButton, Message } from "./message";
import { ONE_LINE, SECONDARY, TRIMMED } from "./styles";

/** Days left from which a game stands out. */
const SOON = 2;
const TEXT =
  "text-[length:calc(15px*var(--ts))] leading-[calc(1.35*var(--lh))]";
/** For text over a picture: the page's colors, on its card color, as a card's own text color may not be readable there. */
const ON_PICTURE = "text-(--page-text) [--secondary:var(--page-secondary)]";
const FOCUS =
  "rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current";

interface Props {
  card: CardOf<"games">;
}

export function Games({ card }: Props) {
  const { look, showTitle } = card.data;
  const now = useNow(false);
  const {
    data: games,
    loading,
    failed,
    load,
  } = useDownload(savedGames, loadGames);
  const current = offers(games, toDay(now));
  if (!current.length) {
    if (failed)
      return (
        <Message
          icon="wifiOff"
          title="Can't load the games"
          text="They show up here once you're back online."
        >
          <button type="button" class={ACTION} onClick={load}>
            {loading ? "Trying…" : "Try again"}
          </button>
        </Message>
      );
    if (loading) return <Message icon="gamepad" title="Loading the games…" />;
    return (
      <Message
        icon="gift"
        title="No free games right now"
        text="New ones show up here by themselves."
      >
        <a
          class={ACTION}
          href="https://www.gamerpower.com/giveaways"
          target="_blank"
          rel="noreferrer"
        >
          Browse GamerPower
        </a>
      </Message>
    );
  }
  if (look === "spotlight")
    return (
      <div class={clsx("size-full [container-type:size]", TEXT)}>
        <Spotlight games={current} together={card.style.gapY !== null} />
      </div>
    );
  return (
    <div class={clsx("flex size-full flex-col", TEXT)}>
      {showTitle && (
        // Short cards leave the room to the games.
        <div class="mb-[0.92em] flex flex-none items-center gap-[0.6em] text-[0.87em] font-bold [@container(height<150px)]:hidden">
          <span class="card-accent [&>svg]:size-[1.23em]">
            <Icon name="gamepad" />
          </span>
          <span class={clsx("min-w-0 flex-1", ONE_LINE, TRIMMED)}>
            Free games
          </span>
          <span
            class={clsx("font-semibold tabular-nums", SECONDARY, TRIMMED)}
            title={`${current.length} to get`}
          >
            {current.length}
          </span>
        </div>
      )}
      {/* A container of its own, so that sizes in em follow the card's text size, and the room left under the title. */}
      <div class="min-h-0 flex-1 [container-type:size]">
        {look === "list" ? (
          <List games={current} />
        ) : (
          <Covers games={current} />
        )}
      </div>
    </div>
  );
}

interface LookProps {
  games: Offer[];
}

/** Each game on a strip of its picture. Narrow cards leave out the price; the narrowest have the days left under the title, instead of the shop. */
const List = ({ games }: LookProps) => (
  <ScrollList class="flex h-[calc(100%+2*var(--in))] flex-col [--in:4px] [justify-content:safe_var(--ay)] gap-[var(--gy,0.47em)]">
    {games.map((game) => (
      <li key={game.id} class="flex-none">
        <GameLink
          game={game}
          class={clsx(
            "relative flex min-h-[3.6em] items-center gap-[var(--gx,0.53em)] overflow-hidden rounded-[8px] px-[0.67em] py-[0.4em] [@container(width<12em)]:flex-col [@container(width<12em)]:items-start [@container(width<12em)]:justify-center [@container(width<12em)]:gap-[0.2em]",
            ON_PICTURE,
          )}
        >
          <Picture image={game.image} loading="lazy" />
          <span class="absolute inset-0 bg-linear-to-r from-(--page-card)/90 from-45% to-(--page-card)/(--hover) [@container(width<12em)]:to-(--page-card)/80" />
          <span class="relative min-w-0 flex-1 text-start [@container(width<12em)]:w-full [@container(width<12em)]:flex-none">
            <Title
              game={game}
              class={clsx(
                "font-semibold [@container(width<17em)]:text-[0.93em]",
                TRIMMED,
              )}
            />
            <About
              game={game}
              class="[@container(width<12em)]:hidden"
              price="[@container(width<17em)]:hidden"
            />
          </span>
          <Days game={game} class="relative" />
        </GameLink>
      </li>
    ))}
  </ScrollList>
);

/** Pictures with the title on them. */
const Covers = ({ games }: LookProps) => (
  <ScrollList class="grid h-[calc(100%+2*var(--in))] [--in:4px] grid-cols-[repeat(auto-fill,minmax(min(6.2em,100%),1fr))] [align-content:safe_var(--ay)] gap-x-[var(--gx,0.47em)] gap-y-[var(--gy,0.47em)] [@container(width>=17em)]:grid-cols-[repeat(auto-fill,minmax(9.5em,1fr))]">
    {games.map((game) => (
      <li key={game.id} class="min-w-0">
        <GameLink game={game} class={clsx("block", ON_PICTURE)}>
          {/* Never taller than the card, so that the title is always in it. */}
          <Frame class="min-h-[3.2em] max-h-[max(3.2em,100cqh)] rounded-[6px]">
            <Picture image={game.image} loading="lazy" />
            <Days
              game={game}
              short
              class="absolute top-[0.4em] left-[0.4em] [@container(height<3.2em)]:hidden"
            />
            <span class="absolute inset-x-0 bottom-0 bg-linear-to-t from-(--page-card)/90 from-45% to-transparent px-[0.5em] pt-[0.9em] pb-[0.25em] text-start">
              <Title game={game} class="text-[0.87em] font-semibold" />
            </span>
          </Frame>
        </GameLink>
      </li>
    ))}
  </ScrollList>
);

interface SpotlightProps extends LookProps {
  /** The picture, the text and the buttons are kept together by the card's gap. Otherwise the buttons are at the bottom. */
  together: boolean;
}

/** One game at a time, its picture up to the edges of the card and fading into it. Short cards have the picture beside the text, the smallest only the text. */
function Spotlight({ games, together }: SpotlightProps) {
  /** `turn` counts the arrow presses, forward minus back; `step`: the last one, 0 before any. */
  const [{ id, turn, step }, setShown] = useState({
    id: games[0].id,
    turn: 0,
    step: 0,
  });
  // The game shown can end while the page is open.
  const at = Math.max(
    0,
    games.findIndex((g) => g.id === id),
  );
  const game = games[at];
  const beside = (by: number) => games[(at + by + games.length) % games.length];
  const go = (by: number) =>
    setShown({ id: beside(by).id, turn: turn + by, step: by });
  return (
    <div class="flex size-full flex-col gap-[var(--gy,0.75em)]">
      <GameLink
        game={game}
        class="flex min-h-0 flex-col gap-[var(--gy,0.2em)] text-inherit [@container(height<10em)_and_(width>=17em)]:flex-1 [@container(height<10em)_and_(width>=17em)]:flex-row [@container(height<10em)_and_(width>=17em)]:gap-[var(--gx,0.5em)] [@container(height<10em)_and_(width>=17em)]:[align-items:var(--ay)]"
      >
        <Frame class="-mt-(--pt) -mr-(--pr) -ml-(--pl) min-h-0 [mask:linear-gradient(#000_70%,#0000)] [@container(height<5.4em)]:hidden [@container(height<10em)_and_(width>=17em)]:mr-0 [@container(height<10em)_and_(width>=17em)]:-mb-(--pb) [@container(height<10em)_and_(width>=17em)]:aspect-auto [@container(height<10em)_and_(width>=17em)]:w-[45%] [@container(height<10em)_and_(width>=17em)]:flex-none [@container(height<10em)_and_(width>=17em)]:self-stretch [@container(height<10em)_and_(width>=17em)]:[mask:linear-gradient(90deg,#000_70%,#0000)]">
          {/* The games before and after wait on each side, already loaded; 1px further, or their edge can show. Keyed by turn, so that each picture slides on from where it is. */}
          {(games.length > 1 ? [-1, 0, 1] : [0]).map((by) => (
            <Picture
              key={turn + by}
              image={beside(by).image}
              loading="eager"
              class={clsx(
                "transition-[translate] duration-250 ease-out motion-reduce:transition-none",
                by < 0 && "-translate-x-[calc(100%+1px)]",
                by > 0 && "translate-x-[calc(100%+1px)]",
              )}
            />
          ))}
          <Days game={game} class="absolute top-[0.9em] left-[0.9em]" />
        </Frame>
        <span
          key={turn}
          class={clsx(
            "min-w-0 flex-none [@container(height<10em)_and_(width>=17em)]:flex-1",
            TRIMMED,
            // Not when the page opens: only once an arrow is pressed.
            step !== 0 &&
              "transition-[opacity,translate] duration-200 ease-out starting:opacity-0",
            step > 0 && "motion-safe:starting:translate-x-2",
            step < 0 && "motion-safe:starting:-translate-x-2",
          )}
        >
          <Title
            game={game}
            class="text-[1.35em] leading-[calc(1.25*var(--lh))] font-semibold [@container(width<13.4em)]:text-[1em]"
          />
          <About game={game} />
          <Days
            game={game}
            class="mt-[0.3em] hidden! [@container(height<5.4em)]:inline-flex!"
          />
        </span>
      </GameLink>
      <div
        class={clsx(
          "@container flex-none [@container(width<11em)]:hidden [@container(height<10em)]:hidden",
          !together && "mt-auto",
        )}
      >
        <div class="flex items-center gap-[var(--gx,0.4em)]">
          <a
            class="mr-auto flex h-[max(24px,2.3em)] min-w-0 items-center rounded-[0.5em] bg-(--card-accent) px-[0.9em] text-[0.93em] font-semibold text-(--page-text) no-underline hover:opacity-85 active:opacity-70 focus-visible:outline-2 focus-visible:outline-current"
            href={game.url}
            target="_blank"
            rel="noreferrer"
          >
            <span class="truncate">Get it free</span>
          </a>
          {games.length > 1 && (
            <>
              <span
                class={clsx(
                  "mr-[0.3em] text-[0.83em] whitespace-nowrap tabular-nums [@container(width<15em)]:hidden",
                  SECONDARY,
                  TRIMMED,
                )}
              >
                {at + 1} / {games.length}
              </span>
              <CardIconButton
                icon="left"
                label="Previous game"
                class={ARROW}
                onClick={() => go(-1)}
              />
              <CardIconButton
                icon="right"
                label="Next game"
                class={ARROW}
                onClick={() => go(1)}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const ARROW = clsx(
  BUTTON,
  "grid size-[max(24px,2.15em)] flex-none place-items-center p-0 [&>svg]:size-[1.1em]",
);

interface GameLinkProps {
  game: Offer;
  class: string;
  children: ComponentChildren;
}

/** Opens the page to get a game from, in a new tab. */
const GameLink = ({ game, class: layout, children }: GameLinkProps) => (
  <a
    class={clsx("group no-underline", FOCUS, layout)}
    href={game.url}
    target="_blank"
    rel="noreferrer"
    title={game.title}
  >
    {children}
  </a>
);

interface PartProps {
  game: Offer;
  class?: string;
}

const Title = ({ game, class: size }: PartProps) => (
  <span class={clsx("block group-hover:underline", ONE_LINE, size)}>
    {game.title}
  </span>
);

interface AboutProps extends PartProps {
  /** Class that hides the price where there is no room for it. */
  price?: string;
}

/** The shop and the usual price. */
const About = ({ game, class: extra, price }: AboutProps) => (
  <span class={clsx("block text-[0.83em]", ONE_LINE, SECONDARY, extra)}>
    {game.shop}
    {game.worth && (
      <span class={price}>
        {game.shop && " · "}
        <s class="tabular-nums">{game.worth}</s>
      </span>
    )}
  </span>
);

interface DaysProps extends PartProps {
  /** Without the icon, where there is little room. */
  short?: boolean;
}

/** The days left, on a badge that can be over a picture. */
const Days = ({ game: { days }, short, class: place }: DaysProps) => (
  <span
    class={clsx(
      "inline-flex flex-none items-center gap-[0.27em] rounded-full px-[0.55em] text-[0.73em] leading-[1.64em] font-bold whitespace-nowrap text-(--page-text) tabular-nums [&>svg]:size-[1em] [&>svg]:stroke-[2.6]",
      days <= SOON ? "bg-(--warning)" : "bg-(--page-card)/90",
      place,
    )}
    title={leftText(days)}
  >
    {!short && <Icon name="clock" />}
    {days ? `${days} ${days === 1 ? "day" : "days"}` : "Today"}
  </span>
);

interface FrameProps {
  class: string;
  children: ComponentChildren;
}

const Frame = ({ class: size, children }: FrameProps) => (
  <span
    class={clsx(
      "relative block aspect-[460/215] overflow-hidden bg-current/(--soft)",
      size,
    )}
  >
    {children}
  </span>
);

interface PictureProps {
  image: string;
  loading: "lazy" | "eager";
  class?: string;
}

/** A game's picture, filling its frame; an icon when it can't be loaded, e.g. offline. */
function Picture({ image, loading, class: motion }: PictureProps) {
  const [failed, setFailed] = useImageFailed();
  return (
    <span
      class={clsx(
        "absolute inset-0 grid place-items-center [&>svg]:h-auto [&>svg]:max-h-[70%] [&>svg]:w-[min(40%,44px)] [&>svg]:opacity-50 [&>svg]:[stroke-width:1.4]",
        motion,
      )}
    >
      {!image || failed === image ? (
        <Icon name="gamepad" />
      ) : (
        <img
          class="absolute inset-0 size-full object-cover"
          src={image}
          alt=""
          loading={loading}
          referrerpolicy="no-referrer"
          onError={() => setFailed(image)}
        />
      )}
    </span>
  );
}
