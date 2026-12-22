import type { ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";

import type { IconName } from "@/components/ui/icon";
import { Icon } from "@/components/ui/icon";
import { useGames } from "@/hooks/use-games";
import { useNow } from "@/hooks/use-now";
import type { Offer } from "@/model/games";
import { leftText, offers } from "@/model/games";
import { toDay } from "@/model/todo";
import type { CardOf } from "@/model/types";
import { clsx } from "@/utils";
import { ScrollList } from "./list-parts";
import { ACTION, BUTTON, Message } from "./message";
import { ONE_LINE, SECONDARY, TRIMMED, WARNING } from "./styles";

/** Days left from which a game stands out. */
const SOON = 2;
const FOCUS =
  "rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current";

interface Props {
  card: CardOf<"games">;
}

export function Games({ card }: Props) {
  const { look } = card.data;
  const now = useNow(false);
  const { games, loading, failed, load } = useGames();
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
  return (
    // A container of its own, so that sizes in em follow the card's text size.
    <div class="size-full text-[length:calc(15px*var(--ts))] leading-[calc(1.35*var(--lh))] [container-type:size]">
      {look === "list" && <List games={current} />}
      {look === "covers" && <Covers games={current} />}
      {look === "spotlight" && (
        <Spotlight games={current} together={card.style.gapY !== null} />
      )}
    </div>
  );
}

interface LookProps {
  games: Offer[];
}

/** The smallest cards have no room for the pictures, nor narrow ones for the shop and the price. */
const List = ({ games }: LookProps) => (
  <ScrollList class="flex h-[calc(100%+2*var(--in))] flex-col [--in:4px] [justify-content:safe_var(--ay)] gap-[var(--gy,1.2em)] [@container(width<17em)]:gap-[var(--gy,0.85em)]">
    {games.map((game) => (
      <li key={game.id} class="flex-none">
        <GameLink
          game={game}
          class="grid grid-cols-[6.4em_minmax(0,1fr)_auto] items-center gap-[var(--gx,0.7em)] [@container(width<17em)]:grid-cols-[4.3em_minmax(0,1fr)] [@container(width<7.4em)]:grid-cols-1"
        >
          <Art image={game.image} class="[@container(width<7.4em)]:hidden" />
          <span class={clsx("min-w-0 text-start", TRIMMED)}>
            <Title game={game} class="[@container(width<17em)]:text-[0.9em]" />
            <About game={game} shop="[@container(width<17em)]:hidden" />
          </span>
          <Price
            game={game}
            class={clsx(
              "text-[0.83em] [@container(width<17em)]:hidden",
              TRIMMED,
            )}
          />
        </GameLink>
      </li>
    ))}
  </ScrollList>
);

const Covers = ({ games }: LookProps) => (
  <ScrollList class="grid h-[calc(100%+2*var(--in))] [--in:4px] grid-cols-[repeat(auto-fill,minmax(min(7.4em,100%),1fr))] [align-content:safe_var(--ay)] gap-x-[var(--gx,0.8em)] gap-y-[var(--gy,0.85em)]">
    {games.map((game) => (
      <li key={game.id} class="min-w-0">
        <GameLink game={game} class="block">
          {/* Never so tall that the text below is out of the card. */}
          <Art
            image={game.image}
            class="mb-[0.35em] max-h-[calc(100cqh-2.8em*var(--lh))] [@container(height<5.4em)]:hidden"
          />
          <span class={clsx("block", TRIMMED)}>
            <Title game={game} class="text-[0.93em]" />
            <About game={game} shop="hidden" />
          </span>
        </GameLink>
      </li>
    ))}
  </ScrollList>
);

interface SpotlightProps extends LookProps {
  /** The picture, the text and the buttons are kept together by the card's gap. Otherwise the buttons are at the bottom. */
  together: boolean;
}

/** One game at a time. Short cards have the picture beside the text, the smallest only the text. */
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
    <div class="flex size-full flex-col [justify-content:safe_var(--ay)] gap-[var(--gy,0.75em)]">
      <GameLink
        game={game}
        class="flex min-h-0 flex-col gap-[var(--gy,0.5em)] [@container(height<10em)_and_(width>=17em)]:flex-1 [@container(height<10em)_and_(width>=17em)]:flex-row [@container(height<10em)_and_(width>=17em)]:gap-[var(--gx,0.8em)] [@container(height<10em)_and_(width>=17em)]:[align-items:var(--ay)]"
      >
        <Frame class="min-h-0 [@container(height<5.4em)]:hidden [@container(height<10em)_and_(width>=17em)]:max-h-full [@container(height<10em)_and_(width>=17em)]:w-[45%] [@container(height<10em)_and_(width>=17em)]:flex-none">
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
          <About game={game} shop="[@container(width<7.4em)]:hidden">
            {game.worth && (
              <span class="[@container(width<13.4em)]:hidden">
                <span class={SECONDARY}> · </span>
                <Price game={game} />
              </span>
            )}
          </About>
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
            class={clsx(ACTION, "mr-auto min-w-0")}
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
              <Arrow icon="left" label="Previous game" onClick={() => go(-1)} />
              <Arrow icon="right" label="Next game" onClick={() => go(1)} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface ArrowProps {
  icon: IconName;
  label: string;
  onClick: () => void;
}

const Arrow = ({ icon, label, onClick }: ArrowProps) => (
  <button
    type="button"
    class={clsx(
      BUTTON,
      "grid size-[max(24px,2.15em)] flex-none place-items-center p-0 [&>svg]:size-[1.1em]",
    )}
    title={label}
    aria-label={label}
    onClick={onClick}
  >
    <Icon name={icon} />
  </button>
);

interface GameLinkProps {
  game: Offer;
  class: string;
  children: ComponentChildren;
}

/** Opens the page to get a game from, in a new tab. */
const GameLink = ({ game, class: layout, children }: GameLinkProps) => (
  <a
    class={clsx("group text-inherit no-underline", FOCUS, layout)}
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

const Price = ({ game, class: size }: PartProps) => (
  <s class={clsx("tabular-nums", SECONDARY, size)}>{game.worth}</s>
);

interface AboutProps {
  game: Offer;
  /** Class that hides the shop where there is no room for it. */
  shop: string;
  children?: ComponentChildren;
}

/** The days left come first, so a narrow card doesn't cut them off. */
const About = ({ game, shop, children }: AboutProps) => (
  <span class={clsx("block text-[0.83em]", ONE_LINE)}>
    <span
      class={game.days <= SOON ? clsx(WARNING, "font-semibold") : SECONDARY}
    >
      {leftText(game.days)}
    </span>
    {game.shop && <span class={clsx(SECONDARY, shop)}> · {game.shop}</span>}
    {children}
  </span>
);

interface ArtProps {
  image: string;
  class: string;
}

const Art = ({ image, class: size }: ArtProps) => (
  <Frame class={size}>
    <Picture image={image} loading="lazy" />
  </Frame>
);

interface FrameProps {
  class: string;
  children: ComponentChildren;
}

const Frame = ({ class: size, children }: FrameProps) => (
  <span
    class={clsx(
      "relative block aspect-[460/215] w-full overflow-hidden rounded-[6px] bg-current/10",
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
  /** The address that couldn't be loaded. */
  const [failed, setFailed] = useState("");
  useEffect(() => {
    if (!failed) return;
    const retry = () => setFailed("");
    addEventListener("online", retry);
    return () => removeEventListener("online", retry);
  }, [failed]);
  return (
    <span
      class={clsx(
        "absolute inset-0 grid place-items-center [&>svg]:h-auto [&>svg]:max-h-[70%] [&>svg]:w-[min(40%,44px)] [&>svg]:opacity-55 [&>svg]:[stroke-width:1.4]",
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
