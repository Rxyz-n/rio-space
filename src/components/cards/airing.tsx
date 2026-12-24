import type { ComponentChildren } from "preact";
import { useState } from "preact/hooks";

import { Icon } from "@/components/ui/icon";
import { useDownload } from "@/hooks/use-download";
import { useImageFailed } from "@/hooks/use-image-failed";
import { useNow } from "@/hooks/use-now";
import type { Episode } from "@/model/airing";
import {
  dayStart,
  daysFrom,
  isFinale,
  isNew,
  leftText,
  passes,
  ringFill,
  upcoming,
} from "@/model/airing";
import type { CardOf } from "@/model/types";
import { loadEpisodes, savedEpisodes } from "@/services/airing";
import { clsx, timeText } from "@/utils";
import { ScrollList } from "./list-parts";
import { ACTION, Message } from "./message";
import { ONE_LINE, SECONDARY, TRIMMED } from "./styles";

// Colors by meaning: the accent marks the next episode, Warning a finale, Positive a first episode; the rest stay in the text's color.

/** Text sizes: 15px for the main text, 13px beside it, 11px on badges. */
const PILL =
  "inline-block flex-none rounded-full px-[0.55em] text-[0.73em] leading-[1.64em] font-bold whitespace-nowrap tabular-nums";
const PLAIN_PILL = clsx(PILL, "bg-current/(--soft)");
const HOT_PILL = clsx(PILL, "bg-(--card-accent)/(--soft)");
const TAG = clsx(PILL, "tracking-[0.02em] text-(--page-text) uppercase");
/** A line with a faint bar on its left. */
const PLAIN_BAR =
  "border-0 border-l-[3px] border-solid border-current/(--soft) pl-[0.53em]";
/** Lines of a list that scrolls, with room for the accents of trimmed text: see ScrollList. */
const LINES =
  "flex min-h-0 flex-1 flex-col [--in:4px] gap-y-[var(--gy,0.53em)]";
/** Not rounded, as it would round the bars too: see PLAIN_BAR. */
const FOCUS =
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current";

interface Props {
  card: CardOf<"airing">;
}

export function Airing({ card }: Props) {
  const { look, showTitle } = card.data;
  const now = useNow(false).getTime();
  const {
    data: episodes,
    loading,
    failed,
    load,
  } = useDownload(savedEpisodes, loadEpisodes);
  const next = upcoming(
    episodes.filter((e) => passes(e, card.data)),
    now,
  );
  if (!next.length) {
    if (failed)
      return (
        <Message
          icon="wifiOff"
          title="Can't load the schedule"
          text="It shows up here once you're back online."
        >
          <button type="button" class={ACTION} onClick={load}>
            {loading ? "Trying…" : "Try again"}
          </button>
        </Message>
      );
    if (loading) return <Message icon="tv" title="Loading the schedule…" />;
    if (upcoming(episodes, now).length)
      return (
        <Message
          icon="filter"
          title="No shows match"
          text="Choose more countries, formats or fewer fans in Content."
        />
      );
    return (
      <Message
        icon="tv"
        title="Nothing airing this week"
        text="New episodes show up here by themselves."
      >
        <a
          class={ACTION}
          href="https://anilist.co/airing"
          target="_blank"
          rel="noreferrer"
        >
          Browse AniList
        </a>
      </Message>
    );
  }
  return (
    <div class="flex size-full flex-col text-[length:calc(15px*var(--ts))] leading-[calc(1.35*var(--lh))]">
      {showTitle && (
        <div class="mb-[0.92em] flex flex-none items-center gap-[0.6em] text-[0.87em] font-bold">
          <span class="card-accent [&>svg]:size-[1.23em]">
            <Icon name="tv" />
          </span>
          <span class={TRIMMED}>Airing</span>
        </div>
      )}
      {/* A container of its own, so that its parts follow the room left under the title, if it shows. */}
      <div class="relative min-h-0 flex-1 [container-type:size]">
        {look === "covers" && <Covers episodes={next} />}
        {look === "week" && <Week episodes={next} now={now} />}
        {look === "next" && <NextUp episodes={next} now={now} />}
      </div>
    </div>
  );
}

interface LookProps {
  /** The episodes to come, soonest first: there is at least one. */
  episodes: Episode[];
}

interface TimedProps extends LookProps {
  now: number;
}

/** Posters of the next episodes, in rows that scroll. Short cards have only a strip of each, and their times. */
const Covers = ({ episodes }: LookProps) => (
  <ScrollList class="grid h-[calc(100%+2*var(--in))] [--in:4px] grid-cols-[repeat(auto-fill,minmax(min(4.8em,100%),1fr))] content-start gap-x-[var(--gx,0.53em)] gap-y-[var(--gy,0.8em)] [@container(height<8em)]:grid-cols-[repeat(auto-fill,minmax(min(3.2em,100%),1fr))]">
    {episodes.map((e, i) => (
      <li key={`${e.id}-${e.ep}`} class="min-w-0">
        <EpisodeLink episode={e} class="block rounded-sm">
          <span class="relative mb-[0.53em] block">
            {/* Never so tall that the time and the title are out of the card. */}
            <Poster
              src={e.cover}
              class="aspect-[2/3] max-h-[calc(100cqh-3.3em*var(--lh))] [@container(height<8em)]:aspect-auto [@container(height<8em)]:h-[calc(100cqh-0.6em-1.35em*var(--lh))] [@container(height<8em)]:max-h-none"
            />
            <Badges
              episode={e}
              class="absolute top-[0.27em] left-[0.27em] [@container(height<8em)]:hidden"
            />
          </span>
          <span class={i ? PLAIN_PILL : HOT_PILL}>{timeText(e.at)}</span>
          <span
            class={clsx(
              "mt-[0.27em] block text-[0.87em] group-hover:underline [@container(height<8em)]:hidden",
              ONE_LINE,
              TRIMMED,
            )}
          >
            {e.title}
          </span>
        </EpisodeLink>
      </li>
    ))}
  </ScrollList>
);

const DAY_BUTTON =
  "min-w-0 cursor-pointer rounded-[6px] border-0 p-0 text-[0.8em] leading-[2em] focus-visible:outline-2 focus-visible:outline-current";
/** The day shown. Apart from OTHER_DAY, as clsx doesn't settle two classes setting the same property. */
const TODAY = "bg-current/(--hover) font-bold text-inherit";
const OTHER_DAY = clsx(
  "bg-transparent hover:bg-current/(--soft) active:bg-current/(--hover)",
  SECONDARY,
);

/** The next 7 days, today first: a day at a time with buttons for the days, its episodes on a line through the day, or on wide cards all of them in columns of posters. */
function Week({ episodes, now }: TimedProps) {
  const [shown, setShown] = useState(0);
  const days = Array.from({ length: 7 }, (_, k) => {
    const start = new Date(dayStart(now, k));
    return {
      k,
      short: start.toLocaleDateString("en", { weekday: "short" }),
      long: start.toLocaleDateString("en", {
        weekday: "long",
        month: "short",
        day: "numeric",
      }),
      episodes: episodes.filter((e) => daysFrom(now, e.at) === k),
    };
  });
  const hot = episodes[0];
  const day = days[shown];
  /** Episodes in the busiest day: the other columns are filled up to it with empty slots. */
  const most = Math.max(...days.map((d) => d.episodes.length));
  return (
    <>
      <div class="flex h-full flex-col [@container(width>=24em)]:hidden">
        <div class="mb-[0.8em] grid flex-none grid-cols-7 gap-[0.27em]">
          {days.map((d) => (
            <button
              key={d.k}
              type="button"
              class={clsx(DAY_BUTTON, d.k === shown ? TODAY : OTHER_DAY)}
              title={d.long}
              aria-label={d.long}
              aria-pressed={d.k === shown}
              onClick={() => setShown(d.k)}
            >
              <span class="[@container(width<15em)]:hidden">{d.short}</span>
              <span class="hidden [@container(width<15em)]:inline">
                {d.short[0]}
              </span>
            </button>
          ))}
        </div>
        {day.episodes.length ? (
          <ScrollList class={LINES}>
            {day.episodes.map((e, i) => (
              <li key={`${e.id}-${e.ep}`} class="flex-none">
                <EpisodeLink
                  episode={e}
                  class="grid grid-cols-[2.67em_0.8em_2.13em_minmax(0,1fr)_auto] items-center gap-x-[var(--gx,0.53em)] leading-[1.29em]"
                >
                  <span
                    class={clsx(
                      "text-[0.87em] tabular-nums",
                      e === hot ? "card-accent font-semibold" : SECONDARY,
                      TRIMMED,
                    )}
                  >
                    {timeText(e.at)}
                  </span>
                  <Rail
                    hot={e === hot}
                    first={i === 0}
                    last={i === day.episodes.length - 1}
                  />
                  <span class="block">
                    <Poster src={e.cover} class="aspect-square" />
                  </span>
                  <span
                    class={clsx(
                      "text-[0.93em] group-hover:underline",
                      ONE_LINE,
                      TRIMMED,
                    )}
                  >
                    {e.title}
                  </span>
                  <span class="[@container(width<15em)]:hidden">
                    {isFinale(e) || isNew(e) ? (
                      <Badges episode={e} />
                    ) : (
                      <span class={PLAIN_PILL}>{e.ep}</span>
                    )}
                  </span>
                </EpisodeLink>
              </li>
            ))}
          </ScrollList>
        ) : (
          <div
            class={clsx(
              "flex flex-1 flex-col items-center justify-center gap-[0.4em] text-center text-[0.87em] [&>svg]:size-[1.6em] [&>svg]:opacity-50",
              SECONDARY,
            )}
          >
            <Icon name="tv" />
            <span class={TRIMMED}>
              {shown ? "No episodes this day" : "No more episodes today"}
            </span>
          </div>
        )}
      </div>
      <ScrollList class="hidden h-full grid-cols-7 content-start gap-x-[0.27em] [@container(width>=24em)]:grid">
        {days.map((d) => (
          <li key={d.k} class="min-w-0 text-center">
            <div
              class={clsx(
                "mb-[0.53em] rounded-[6px] text-[0.8em] leading-[2em]",
                d.k === 0 ? TODAY : SECONDARY,
              )}
              title={d.long}
            >
              {d.short}
            </div>
            {d.episodes.map((e) => (
              <EpisodeLink
                key={`${e.id}-${e.ep}`}
                episode={e}
                class="mb-[0.53em] block rounded-sm"
              >
                <Poster src={e.cover} class="aspect-[2/3] rounded-[4px]" />
                <span
                  class={clsx(
                    e === hot ? HOT_PILL : PLAIN_PILL,
                    "mt-[0.27em] px-[0.4em] text-[0.67em] leading-[1.6em]",
                  )}
                >
                  {timeText(e.at)}
                </span>
              </EpisodeLink>
            ))}
            {Array.from({ length: most - d.episodes.length }, (_, i) => (
              <EmptySlot key={i} />
            ))}
          </li>
        ))}
      </ScrollList>
    </>
  );
}

/** Where a poster would be, in a day with fewer episodes than the busiest: fainter than a poster, and as tall as one with its time, so that the rows line up. */
const EmptySlot = () => (
  <span aria-hidden="true" class="mb-[0.53em] block">
    <span class="grid aspect-[2/3] place-items-center rounded-[4px] bg-current/(--soft) [&>svg]:h-auto [&>svg]:w-[min(40%,32px)] [&>svg]:opacity-50">
      <Icon name="tv" />
    </span>
    <span
      class={clsx(
        PLAIN_PILL,
        "invisible mt-[0.27em] px-[0.4em] text-[0.67em] leading-[1.6em]",
      )}
    >
      00:00
    </span>
  </span>
);

/** The next episode under its show's banner, with a ring that fills in its last hour; then the ones after it. Short cards have no banner. */
function NextUp({ episodes, now }: TimedProps) {
  const [e, ...rest] = episodes;
  return (
    <div class="flex h-full flex-col">
      <EpisodeLink episode={e} class="flex flex-none flex-col rounded-sm">
        <Poster
          src={e.banner || e.cover}
          class="mb-[0.8em] h-[6.1em] flex-none rounded-[8px] [@container(height<9em)]:hidden [@container(width<15em)]:h-[4.3em]"
        />
        <span class="flex min-w-0 items-center gap-[var(--gx,0.8em)]">
          <Ring now={now} at={e.at} />
          <span class="min-w-0 flex-1">
            <span
              class={clsx(
                "line-clamp-2 leading-[1.33em] font-semibold group-hover:underline [@container(width<15em)]:text-ellipsis [@container(width<15em)]:whitespace-nowrap",
                TRIMMED,
              )}
            >
              {e.title}
            </span>
            <span class="mt-[0.27em] flex items-center gap-[0.27em] overflow-clip">
              <span class={PLAIN_PILL}>Ep {e.ep}</span>
              <Badges episode={e} />
            </span>
          </span>
        </span>
      </EpisodeLink>
      {rest.length > 0 && (
        <ScrollList class={clsx("mt-[0.8em]", LINES)}>
          {rest.map((r) => (
            <li key={`${r.id}-${r.ep}`} class="flex-none">
              <EpisodeLink
                episode={r}
                class={clsx(
                  "grid grid-cols-[2.7em_minmax(0,1fr)] gap-x-[var(--gx,0.53em)] text-[0.87em] leading-[1.23em]",
                  PLAIN_BAR,
                )}
              >
                <span class={clsx("tabular-nums", SECONDARY, TRIMMED)}>
                  {timeText(r.at)}
                </span>
                <span class={clsx("group-hover:underline", ONE_LINE, TRIMMED)}>
                  {r.title}
                </span>
              </EpisodeLink>
            </li>
          ))}
        </ScrollList>
      )}
    </div>
  );
}

interface RailProps {
  hot: boolean;
  first: boolean;
  last: boolean;
}

/** A dot on the line through the day, filled in the accent for the next episode. The line stops at the dot, rather than going under it, so that the empty dots show the card through. It reaches into the gaps between lines, but not above the first or below the last. */
const Rail = ({ hot, first, last }: RailProps) => (
  <span class="-my-[calc(var(--gy,0.53em)/2)] flex flex-col items-center self-stretch">
    <span
      class={clsx("w-[2px] flex-1 bg-current/(--soft)", first && "invisible")}
    />
    <span
      class={clsx(
        "flex-none rounded-full",
        hot
          ? "size-[0.73em] bg-(--card-accent) shadow-[0_0_0_3px_color-mix(in_srgb,var(--card-accent)_var(--soft),transparent)]"
          : "size-[0.6em] shadow-[inset_0_0_0_2px_color-mix(in_srgb,currentcolor_var(--edge),transparent)]",
      )}
    />
    <span
      class={clsx("w-[2px] flex-1 bg-current/(--soft)", last && "invisible")}
    />
  </span>
);

interface RingProps {
  now: number;
  at: number;
}

/** Fills up in the hour before the episode, with the time left inside. */
const Ring = ({ now, at }: RingProps) => (
  <span class="relative block size-[3.73em] flex-none [@container(width<15em)]:size-[3.2em]">
    <svg
      class="block size-full -rotate-90"
      viewBox="0 0 58 58"
      aria-hidden="true"
    >
      <circle
        cx="29"
        cy="29"
        r="25"
        fill="none"
        stroke-width="4"
        class="stroke-current/(--soft)"
      />
      <circle
        cx="29"
        cy="29"
        r="25"
        fill="none"
        stroke-width="4"
        stroke-linecap="round"
        pathLength={1}
        stroke-dasharray={`${ringFill(now, at)} 1`}
        class="stroke-(--card-accent)"
      />
    </svg>
    <b class="card-accent absolute inset-0 grid place-items-center tabular-nums [@container(width<15em)]:text-[0.87em]">
      <span class={TRIMMED}>{leftText(now, at)}</span>
    </b>
  </span>
);

interface BadgesProps {
  episode: Episode;
  class?: string;
}

/** Finale and New, in words as well as in color. */
const Badges = ({ episode, class: place }: BadgesProps) => (
  <span class={clsx("flex gap-[0.27em]", place)}>
    {isFinale(episode) && (
      <span class={clsx(TAG, "bg-(--warning)")}>Finale</span>
    )}
    {isNew(episode) && <span class={clsx(TAG, "bg-(--positive)")}>New</span>}
  </span>
);

interface EpisodeLinkProps {
  episode: Episode;
  class: string;
  children: ComponentChildren;
}

/** Opens the show's page on AniList, in a new tab. */
const EpisodeLink = ({
  episode,
  class: layout,
  children,
}: EpisodeLinkProps) => (
  <a
    class={clsx("group text-inherit no-underline", FOCUS, layout)}
    href={episode.url}
    target="_blank"
    rel="noreferrer"
    title={`${episode.title} · Ep ${episode.ep} · ${timeText(episode.at)}`}
  >
    {children}
  </a>
);

interface PosterProps {
  src: string;
  /** Its size and shape. */
  class: string;
}

/** A show's picture, filling its box; an icon when it can't be loaded, e.g. offline. */
function Poster({ src, class: size }: PosterProps) {
  const [failed, setFailed] = useImageFailed();
  return (
    <span
      class={clsx(
        "relative block w-full overflow-hidden rounded-[6px] bg-current/(--soft)",
        size,
      )}
    >
      {!src || failed === src ? (
        <span class="absolute inset-0 grid place-items-center opacity-50 [&>svg]:h-auto [&>svg]:max-h-[70%] [&>svg]:w-[min(40%,32px)]">
          <Icon name="tv" />
        </span>
      ) : (
        <img
          class="absolute inset-0 size-full object-cover"
          src={src}
          alt=""
          loading="lazy"
          referrerpolicy="no-referrer"
          onError={() => setFailed(src)}
        />
      )}
    </span>
  );
}
