import type { ComponentChildren } from "preact";
import { useState } from "preact/hooks";

import { Icon } from "@/components/ui/icon";
import { Popover } from "@/components/ui/popover";
import { useAddFiles } from "@/hooks/use-add-files";
import { useMusic } from "@/hooks/use-music";
import { useSize } from "@/hooks/use-size";
import { clockText } from "@/model/music";
import type { CardOf, Song } from "@/model/types";
import { addSong } from "@/services/music";
import { writeData } from "@/store/actions";
import { clamp, clsx } from "@/utils";
import { TitleRow } from "./list-parts";
import { CardIconButton } from "./message";
import { AddSongs, MusicList } from "./music-list";
import { Cover, OPAQUE_SOFT, PlayingBars, Seek } from "./music-parts";
import { Spectrum } from "./music-spectrum";
import {
  ALERT,
  ONE_LINE,
  PAGE_COLORS,
  SECONDARY,
  TRIM,
  TRIMMED,
} from "./styles";

/** Height a card needs for the title, the song and the buttons one under another, in em. */
const FULL = 10;

const ROUND =
  "grid flex-none cursor-pointer place-items-center rounded-full border-0 p-0 text-inherit focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current [&>svg]:fill-current";
const STEP = clsx(
  ROUND,
  "size-[max(24px,2.13em)] bg-(--card-accent)/(--soft) hover:bg-(--card-accent)/(--hover) active:bg-(--card-accent)/(--press) [&>svg]:size-[1em]",
);

/** The name of the song, which opens the list. */
const NAMES =
  "block w-full cursor-pointer rounded-sm border-0 bg-transparent p-0 text-start leading-[calc(1.25*var(--lh))] hover:opacity-85 active:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current";

interface Props {
  card: CardOf<"music">;
}

/** Plays songs from the computer. Low cards have everything on one line. */
export function Music({ card }: Props) {
  const { id, data, style } = card;
  const { look, songs } = data;
  const music = useMusic(card);
  const { song, index, at, on } = music;
  const { ref, size } = useSize();
  const { status, busy, add } = useAddFiles(addSong, "Adding the song…");
  /** The list is only made once it is opened: it can be long. */
  const [opened, setOpened] = useState(false);

  const em = (15 * style.text.size) / 100;
  // In em, for the parts to fit at any text size.
  const [w, h] = size ? [size.w / em, size.h / em] : [0, 0];

  const addButton = (
    <AddSongs
      busy={busy}
      // The list has room for it.
      small={!song && w < 9}
      onPick={async (files) => {
        const added = await add(files);
        if (added.length)
          writeData("music", id, (d) => ({ songs: [...d.songs, ...added] }));
      }}
    />
  );
  const list = (
    label: string,
    trigger: ComponentChildren,
    triggerClass: string,
  ) => (
    <Popover
      label={label}
      trigger={trigger}
      triggerClass={triggerClass}
      class={clsx(
        "flex-col p-1.5 [:popover-open]:flex [-webkit-text-stroke:0]",
        PAGE_COLORS,
      )}
      under="[data-id]"
      onOpen={() => setOpened(true)}
    >
      {() =>
        opened && (
          <MusicList
            look={look}
            songs={songs}
            index={index}
            played={at / songs[index].length}
            status={status}
            onPick={music.pick}
            onDelete={(i) => {
              music.leave(i);
              writeData("music", id, (d) => ({
                songs: d.songs.filter((s) => s.id !== songs[i].id),
              }));
            }}
          >
            {addButton}
          </MusicList>
        )
      }
    </Popover>
  );

  const content = () => {
    if (!size) return null;
    if (!song) return <Empty h={h} status={status} button={addButton} />;
    const artist = music.failed ? (
      <div class={clsx("text-[0.87em]", ONE_LINE, ALERT)}>Can't be played</div>
    ) : (
      song.artist && (
        <div class={clsx("text-[0.87em]", ONE_LINE, SECONDARY)}>
          {song.artist}
        </div>
      )
    );
    const back = (
      <CardIconButton
        icon="skip"
        label="Previous"
        class={clsx(STEP, "[&>svg]:-scale-x-100")}
        onClick={music.back}
      />
    );
    const next = (
      <CardIconButton
        icon="skip"
        label="Next"
        class={STEP}
        onClick={music.next}
      />
    );
    const play = (look: string) => (
      <CardIconButton
        icon={on ? "pause" : "play"}
        label={on ? "Pause" : "Play"}
        class={clsx(ROUND, look)}
        onClick={music.toggle}
      />
    );
    const played = at / song.length;
    const openList = list(
      `Songs: ${song.name}`,
      <>
        <div class={clsx("font-bold", ONE_LINE)}>{song.name}</div>
        {artist}
      </>,
      NAMES,
    );

    if (h < FULL) {
      const { padding } = style;
      // Reaches into the card's padding rather than getting small.
      const ring = clamp(
        size.h + 2 * Math.min(padding[0], padding[2]) - 12,
        24,
        2.93 * em,
      );
      return (
        <div
          class={clsx(
            "flex w-full flex-none items-center gap-[var(--gx,0.8em)]",
            // Without the name, which fills the line.
            w < 11.5 && "justify-center",
          )}
          style={{
            height: `${ring}px`,
            marginBlock: `${Math.min(0, (size.h - ring) / 2)}px`,
          }}
        >
          {w >= 7.5 && (
            <span
              class="turn grid flex-none"
              style={{ width: `${ring * 0.91}px`, height: `${ring * 0.91}px` }}
            >
              <Cover song={song} class="size-full rounded-full" />
            </span>
          )}
          {w >= 11.5 && (
            <div class="min-w-0 flex-1">
              <div class={clsx(w >= 27 && "max-w-[8em]")}>{openList}</div>
            </div>
          )}
          {w >= 18 && <PlayingBars />}
          {w >= 27 && (
            <span
              class={clsx(
                "flex-none text-[0.8em] whitespace-nowrap tabular-nums",
                SECONDARY,
              )}
            >
              {clockText(at)} / {clockText(song.length)}
            </span>
          )}
          <div class="flex flex-none items-center gap-[0.67em]">
            {w >= 18 && back}
            <div
              class="grid place-items-center rounded-full"
              style={{
                width: `${ring}px`,
                height: `${ring}px`,
                background: `conic-gradient(var(--card-accent) ${played * 100}%, color-mix(in srgb, var(--card-accent) var(--soft), transparent) 0)`,
              }}
            >
              {play(
                clsx(
                  "size-[82%] hover:bg-[color-mix(in_srgb,var(--card-accent)_var(--hover),var(--page-card))] active:bg-[color-mix(in_srgb,var(--card-accent)_var(--press),var(--page-card))] [&>svg]:size-[45%]",
                  OPAQUE_SOFT,
                ),
              )}
            </div>
            {w >= 15 && next}
          </div>
        </div>
      );
    }

    const names = (oneLine: boolean) => (
      <div class={clsx("min-w-0", oneLine && "flex-1", TRIMMED)}>
        <div
          class={clsx(
            "font-bold",
            oneLine ? ONE_LINE : "line-clamp-3 [overflow-wrap:anywhere]",
          )}
          title={song.name}
        >
          {song.name}
        </div>
        {artist}
      </div>
    );
    const time = (seconds: number, end?: boolean) =>
      w >= 13.5 && (
        <span
          class={clsx(
            "min-w-[2.8em] flex-1 text-[0.8em] tabular-nums",
            end ? "text-end" : "text-start",
            SECONDARY,
            style.text.trim && TRIM,
          )}
        >
          {clockText(seconds)}
        </span>
      );
    const bigPlay = play(
      "size-[2.67em] bg-(--card-accent) text-(--page-text) hover:opacity-85 active:opacity-70 [&>svg]:size-[1.25em]",
    );
    const controls = (
      <div class="flex w-full flex-none items-center justify-center gap-[min(var(--gx,0.8em),3.6cqw)]">
        {time(at)}
        {w >= 9 && back}
        {bigPlay}
        {w >= 9 && next}
        {time(song.length, true)}
      </div>
    );
    const title = (
      <TitleRow
        icon="music"
        class={clsx(
          "w-full text-start",
          // Without the room above its letters: the button at the bottom reaches the padding too.
          style.text.trim
            ? "-mt-[0.17em]"
            : "-mt-[calc((0.675*var(--lh)-0.445)*1em)]",
        )}
      >
        <span class={clsx("min-w-0 flex-1", ONE_LINE, TRIMMED)}>Music</span>
        {list(
          "Songs",
          <>
            {index + 1} of {songs.length}
            <Icon name="down" />
          </>,
          clsx(
            // Taller than the row, which stays as tall as its text.
            "-my-1.5 -mr-1 flex h-[max(24px,2em)] flex-none cursor-pointer items-center gap-[0.3em] rounded-[0.5em] border-0 bg-transparent pr-[0.45em] pl-[0.6em] font-normal tabular-nums hover:bg-(--card-accent)/(--soft) active:bg-(--card-accent)/(--hover) focus-visible:outline-2 focus-visible:outline-current [&>svg]:size-[1em] [&>svg]:transition-[rotate] [&>svg]:duration-150 motion-reduce:[&>svg]:transition-none [&:has(+:popover-open)]:bg-(--card-accent)/(--soft) [&:has(+:popover-open)>svg]:rotate-180",
            "text-(--secondary) hover:text-inherit [&:has(+:popover-open)]:text-inherit",
          ),
        )}
      </TitleRow>
    );
    if (look === "spectrum") {
      /** The buttons fit beside the name. */
      const beside = w >= 18;
      const large = w >= 32;
      /** Lower cards need the room for the bars: the name opens the list there. */
      const titled = h >= (beside ? 12 : 13.5);
      return (
        <>
          {titled && title}
          <div class="flex min-h-0 w-full flex-col">
            <Spectrum
              wave={song.wave}
              on={on}
              count={clamp(Math.round(size.w / 11), 8, 64)}
              height={size.h * 0.35}
            />
            <Seek song={song} at={at} line onSeek={music.seek} />
            {beside && (
              <div class="mt-[0.2em] flex flex-none">
                {time(at)}
                {time(song.length, true)}
              </div>
            )}
          </div>
          <div class="flex w-full flex-none items-center gap-[0.8em]">
            <Cover
              song={song}
              class={clsx(
                large
                  ? "size-[4.27em]"
                  : beside
                    ? "size-[3.47em]"
                    : "size-[2.67em]",
                song.cover ? "rounded-lg" : "rounded-full",
              )}
            />
            <div
              class={clsx("min-w-0 flex-1 text-start", large && "text-[1.2em]")}
            >
              {titled ? names(true) : openList}
            </div>
            {beside && (
              <div class="flex flex-none items-center gap-[0.67em]">
                {back}
                {bigPlay}
                {next}
              </div>
            )}
          </div>
          {!beside && controls}
        </>
      );
    }
    return (
      <>
        {title}
        <RecordRow
          song={song}
          on={on}
          narrow={w < 13}
          em={em}
          size={size}
          gap={style.gapY ?? em / 2}
        >
          {names(w < 13)}
        </RecordRow>
        <Seek song={song} at={at} onSeek={music.seek} />
        {controls}
      </>
    );
  };
  return (
    <div
      ref={ref}
      class={clsx(
        "flex size-full flex-col text-[length:calc(15px*var(--ts))] leading-[calc(1.35*var(--lh))]",
        on && "on",
        // Automatic: spread over the card.
        h >= FULL && song && style.gapY === null
          ? "justify-between gap-[0.5em]"
          : "[justify-content:safe_var(--ay)] gap-[var(--gy,0.5em)]",
      )}
    >
      {content()}
    </div>
  );
}

interface RecordProps {
  song: Song;
  on: boolean;
  /** The names go under the record instead of beside it. */
  narrow: boolean;
  em: number;
  /** Of the card's content, px. */
  size: { w: number; h: number };
  /** Between the rows of the card, px. */
  gap: number;
  children: ComponentChildren;
}

/** The record comes out of its sleeve, and turns, while the song plays. */
function RecordRow({ song, on, narrow, em, size, gap, children }: RecordProps) {
  // What is left by the title, the bar, the buttons and the gaps between them.
  const room = size.h - 12 - 3 * gap - (narrow ? 6.5 : 4.1) * em;
  const side = Math.floor(
    Math.max(24, Math.min(room, size.w * (narrow ? 0.64 : 0.352))),
  );
  return (
    <div
      class={clsx(
        "flex w-full min-w-0 flex-none",
        narrow
          ? "flex-col items-center gap-[0.4em] text-center"
          : "items-center gap-[0.93em] text-start",
      )}
    >
      <div
        class="relative flex-none"
        style={{ width: `${side * 1.52}px`, height: `${side}px` }}
      >
        <div
          class="absolute top-[3%] left-0 h-[94%] transition-transform duration-500 ease-out motion-reduce:transition-none"
          style={{
            width: `${side * 0.94}px`,
            transform: `translateX(${side * (on ? 0.57 : 0.2)}px)`,
          }}
        >
          <div class="turn grid size-full place-items-center rounded-full record">
            <span class="relative grid size-[39%] place-items-center rounded-full shadow-[0_0_0_3px_var(--page-card)]">
              {song.cover ? (
                <Cover song={song} class="size-full rounded-full" />
              ) : (
                <span class={clsx("size-full rounded-full", OPAQUE_SOFT)} />
              )}
              <span class="absolute size-[19%] rounded-full bg-(--page-card)" />
            </span>
          </div>
        </div>
        <div class="absolute inset-y-0 left-0" style={{ width: `${side}px` }}>
          <Cover
            song={song}
            bars={12}
            class="size-full rounded-lg shadow-[2px_0_0_var(--page-card)]"
          />
        </div>
      </div>
      {children}
    </div>
  );
}

interface EmptyProps {
  /** Room in the card, in em. */
  h: number;
  /** About the songs being added, or those that couldn't be. */
  status: string;
  button: ComponentChildren;
}

const Empty = ({ h, status, button }: EmptyProps) => (
  <div class="flex w-full flex-col items-center gap-[0.67em] text-center">
    {h >= 9.5 && (
      <span class="grid size-[3.5em] flex-none place-items-center rounded-full record">
        <span class="size-[35%] rounded-full bg-(--page-card)" />
      </span>
    )}
    {h >= 5.5 && (
      <div class="max-w-full">
        <div class="font-bold">No music yet</div>
        <div class={clsx("text-[0.87em]", SECONDARY)} role="status">
          {status || "Add songs from this computer."}
        </div>
      </div>
    )}
    <span title={h < 5.5 ? status : undefined}>{button}</span>
  </div>
);
