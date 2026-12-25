import type { ComponentChildren } from "preact";
import { useEffect, useRef } from "preact/hooks";

import { ACCENT_ACTION } from "@/components/shared/message";
import { ONE_LINE, SECONDARY } from "@/components/shared/styles";
import { FileInput } from "@/components/ui/file-input";
import { Icon } from "@/components/ui/icon";
import type { MusicLook, Song } from "@/model/types";
import { clsx } from "@/utils";
import { clockText } from "./model";
import { Bars, Cover } from "./music-parts";

interface AddProps {
  busy: boolean;
  /** Only the icon, for narrow cards. */
  small?: boolean;
  onPick: (files: File[]) => void;
}

export const AddSongs = ({ busy, small, onPick }: AddProps) => (
  // biome-ignore lint/a11y/noLabelWithoutControl: FileInput is its control
  <label
    title={small ? "Add songs" : undefined}
    class={clsx(
      ACCENT_ACTION,
      "flex-none gap-[0.45em] whitespace-nowrap has-focus-visible:outline-2 has-focus-visible:outline-current has-disabled:pointer-events-none has-disabled:opacity-50 [&>svg]:size-[1.15em]",
    )}
  >
    <Icon name="plus" />
    <span class={small ? "sr-only" : undefined}>Add songs</span>
    <FileInput accept="audio/*" multiple disabled={busy} onPick={onPick} />
  </label>
);

interface Props {
  look: MusicLook;
  songs: Song[];
  /** Position of the current song. */
  index: number;
  /** How much of it has played, from 0 to 1. */
  played: number;
  /** About the songs being added; "" for how many there are. */
  status: string;
  onPick: (index: number) => void;
  onDelete: (index: number) => void;
  /** The button to add songs. */
  children: ComponentChildren;
}

/** The songs of a card, in the popover under it. */
export function MusicList({
  look,
  songs,
  index,
  played,
  status,
  onPick,
  onDelete,
  children,
}: Props) {
  const list = useRef<HTMLUListElement>(null);
  // Opens with the current song in the middle.
  useEffect(() => {
    const el = list.current!;
    const row = el.children[index] as HTMLElement;
    el.scrollTop = row.offsetTop - (el.clientHeight - row.offsetHeight) / 2;
  }, []);
  const minutes = Math.round(songs.reduce((n, s) => n + s.length, 0) / 60);
  return (
    <>
      <ul
        ref={list}
        class="relative m-0 max-h-[230px] min-h-0 list-none overflow-y-auto overscroll-contain p-0 slim-scrollbar"
        aria-label="Songs"
      >
        {songs.map((song, i) => {
          const current = i === index;
          return (
            <li
              key={song.id}
              class={clsx(
                "group flex h-[46px] items-center rounded-lg pr-2.5",
                current
                  ? "bg-(--card-accent)/(--soft) hover:bg-(--card-accent)/(--hover)"
                  : "hover:bg-(--card-accent)/(--faint)",
              )}
            >
              <button
                type="button"
                class="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg border-0 bg-transparent px-2 text-left leading-tight focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current"
                aria-current={current || undefined}
                onClick={() => onPick(i)}
              >
                {look === "record" && (
                  <span class="relative h-[34px] w-[50px] flex-none">
                    {current && (
                      <span class="absolute top-px left-[17px] size-8 rounded-full bg-[radial-gradient(closest-side,var(--page-card)_0_20%,var(--card-accent)_24%)]" />
                    )}
                    <Cover
                      song={song}
                      bars={6}
                      class="absolute inset-y-0 left-0 w-[34px] rounded-[5px] shadow-[1px_0_0_var(--page-card)]"
                    />
                  </span>
                )}
                <span class="min-w-0 flex-1" title={song.name}>
                  <span class={clsx("block font-semibold", ONE_LINE)}>
                    {song.name}
                  </span>
                  {song.artist && (
                    <span class={clsx("block text-xs", ONE_LINE, SECONDARY)}>
                      {song.artist}
                    </span>
                  )}
                </span>
                {look === "spectrum" && (
                  <Bars
                    wave={song.wave}
                    count={20}
                    played={current ? played : 0}
                    class="h-7 w-[104px] flex-none gap-0.5"
                  />
                )}
              </button>
              {/* The button to delete takes the place of the length. */}
              <span class="relative grid h-7 min-w-8 flex-none items-center">
                <span
                  class={clsx(
                    "text-right text-xs tabular-nums group-hover:opacity-0 group-has-[.delete:focus-visible]:opacity-0",
                    SECONDARY,
                  )}
                >
                  {clockText(song.length)}
                </span>
                <button
                  type="button"
                  class="delete absolute -right-1 grid size-7 cursor-pointer place-items-center rounded-md border-0 bg-transparent p-0 opacity-0 group-hover:opacity-100 hover:bg-(--card-accent)/(--hover) active:bg-(--card-accent)/(--press) focus-visible:opacity-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current [&>svg]:size-3.5"
                  title="Delete"
                  aria-label={`Delete ${song.name}`}
                  onClick={() => onDelete(i)}
                >
                  <Icon name="close" />
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      <div class="mt-1.5 flex flex-none items-center justify-between gap-2.5 border-0 border-t border-solid border-line pt-2 pr-2.5 pb-0.5 pl-0.5">
        {children}
        <span class={clsx("min-w-0 text-right", SECONDARY)} role="status">
          {status ||
            `${songs.length} ${songs.length === 1 ? "song" : "songs"} · ${Math.max(1, minutes)} min`}
        </span>
      </div>
    </>
  );
}
