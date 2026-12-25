import { useEffect, useRef, useState } from "preact/hooks";

import { CardIconButton } from "@/components/shared/message";
import {
  ALERT,
  ONE_LINE,
  PAGE_COLORS,
  SECONDARY,
} from "@/components/shared/styles";
import { Icon } from "@/components/ui/icon";
import { clockText } from "@/components/widgets/music/model";
import { Record, RowCover, Seek } from "@/components/widgets/music/music-parts";
import { useMusic } from "@/hooks/use-music";
import type { CardOf, Palette, Song } from "@/model/types";
import { openNewTab } from "@/services/platform";
import { clsx } from "@/utils";
import { paletteCss } from "@/utils/style";

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-current outline-offset-2";
const PRESSED =
  "bg-(--card-accent)/(--soft) hover:bg-(--card-accent)/(--hover) active:bg-(--card-accent)/(--press)";
const STEP = clsx(
  "grid size-9 flex-none cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 hover:bg-(--card-accent)/(--soft) active:bg-(--card-accent)/(--hover) [&>svg]:size-4 [&>svg]:fill-current",
  FOCUS,
);
const TIME = clsx("flex-none text-xs tabular-nums", SECONDARY);

interface Props {
  /** The music player shown; none when no page has one with songs. */
  card?: CardOf<"music">;
  palette: Palette;
}

/** The window that Rio Space's icon on Chrome's toolbar opens: controls the music without a new tab. */
export const Popup = ({ card, palette }: Props) => (
  <main
    class={clsx(
      "w-[424px] bg-(--page-card) font-ui text-[15px] leading-5 text-(--page-text) select-none",
      PAGE_COLORS,
    )}
    style={paletteCss(palette)}
  >
    {card ? <Player card={card} /> : <Empty />}
  </main>
);

const Empty = () => (
  <div class="flex items-center gap-3 py-3 pr-3 pl-4">
    <div class="min-w-0 flex-1">
      <div class="font-bold">No music yet</div>
      <div class={clsx("text-[13px]", SECONDARY)}>Add songs in a new tab.</div>
    </div>
    <button
      type="button"
      class={clsx(
        "h-8 flex-none cursor-pointer rounded-lg border-0 px-3 text-[13px] font-semibold",
        PRESSED,
        FOCUS,
      )}
      onClick={openNewTab}
    >
      Open a new tab
    </button>
  </div>
);

function Player({ card }: { card: CardOf<"music"> }) {
  const { songs } = card.data;
  const music = useMusic(card);
  const { index, at, on } = music;
  const [open, setOpen] = useState(false);
  const song = music.song!;
  return (
    <>
      <div class="px-3 pt-2 pb-1.5">
        <div class="mb-1.5 flex h-7 items-center gap-2 text-[13px] font-bold">
          <span class="card-accent [&>svg]:size-4">
            <Icon name="music" />
          </span>
          <span class="flex-1">Music</span>
          <button
            type="button"
            class={clsx(
              "-mr-1 flex h-7 cursor-pointer items-center gap-1 rounded-lg border-0 pr-1.5 pl-2.5 font-normal tabular-nums [&>svg]:size-4 [&>svg]:transition-[rotate] [&>svg]:duration-150 motion-reduce:[&>svg]:transition-none",
              open
                ? "bg-(--card-accent)/(--soft) hover:bg-(--card-accent)/(--hover) [&>svg]:rotate-180"
                : "bg-transparent text-(--secondary) hover:bg-(--card-accent)/(--soft) hover:text-inherit active:bg-(--card-accent)/(--hover)",
              FOCUS,
            )}
            aria-expanded={open}
            title="Songs"
            onClick={() => setOpen(!open)}
          >
            {index + 1} of {songs.length}
            <Icon name="down" />
          </button>
        </div>
        {/* As tall for a song without an artist. */}
        <div class={clsx("flex h-12 items-center gap-2", on && "on")}>
          <Record song={song} on={on} side={48} />
          <div class="min-w-0 flex-1 px-1">
            <div class={clsx("font-bold", ONE_LINE)} title={song.name}>
              {song.name}
            </div>
            <div
              class={clsx(
                "text-[13px]",
                ONE_LINE,
                music.failed ? ALERT : SECONDARY,
              )}
            >
              {music.failed ? "Can't be played" : song.artist}
            </div>
          </div>
          <CardIconButton
            icon="skip"
            label="Previous"
            class={clsx(STEP, "[&>svg]:-scale-x-100")}
            onClick={music.back}
          />
          <CardIconButton
            icon={on ? "pause" : "play"}
            label={on ? "Pause" : "Play"}
            class={clsx(
              "grid size-11 flex-none cursor-pointer place-items-center rounded-full border-0 p-0 [&>svg]:size-5 [&>svg]:fill-current",
              PRESSED,
              FOCUS,
            )}
            onClick={music.toggle}
          />
          <CardIconButton
            icon="skip"
            label="Next"
            class={STEP}
            onClick={music.next}
          />
        </div>
        <div class="mt-1 flex items-center gap-2.5">
          <span class={TIME}>{clockText(at)}</span>
          {/* 24px to press. */}
          <div class="min-w-0 flex-1 [&>input]:h-6">
            <Seek song={song} at={at} onSeek={music.seek} />
          </div>
          <span class={TIME}>{clockText(song.length)}</span>
        </div>
      </div>
      {open && <Songs songs={songs} index={index} onPick={music.pick} />}
    </>
  );
}

interface SongsProps {
  songs: Song[];
  /** Position of the current one. */
  index: number;
  onPick: (index: number) => void;
}

function Songs({ songs, index, onPick }: SongsProps) {
  const list = useRef<HTMLUListElement>(null);
  // Opens with the current song in sight.
  useEffect(() => {
    list.current!.children[index].scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <ul
      ref={list}
      class="m-0 max-h-[243px] list-none overflow-y-auto overscroll-contain border-0 border-t border-solid border-line p-1.5 text-[13px] leading-[17px] slim-scrollbar"
      aria-label="Songs"
    >
      {songs.map((song, i) => {
        const current = i === index;
        return (
          <li key={song.id}>
            <button
              type="button"
              class={clsx(
                "flex h-[46px] w-full cursor-pointer items-center gap-2.5 rounded-lg border-0 pr-2.5 pl-1.5 text-left",
                current
                  ? "bg-(--card-accent)/(--soft) hover:bg-(--card-accent)/(--hover)"
                  : "bg-transparent hover:bg-(--card-accent)/(--faint) active:bg-(--card-accent)/(--soft)",
                "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current",
              )}
              aria-current={current || undefined}
              title={song.name}
              onClick={() => onPick(i)}
            >
              <RowCover song={song} current={current} />
              <span class="min-w-0 flex-1">
                <span
                  class={clsx("block", current && "font-semibold", ONE_LINE)}
                >
                  {song.name}
                </span>
                {song.artist && (
                  <span class={clsx("block text-xs", ONE_LINE, SECONDARY)}>
                    {song.artist}
                  </span>
                )}
              </span>
              <span class={TIME}>{clockText(song.length)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
