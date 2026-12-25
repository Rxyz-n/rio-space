import { Icon } from "@/components/ui/icon";
import { useImage } from "@/hooks/use-image";
import type { Song } from "@/model/types";
import { clamp, clsx } from "@/utils";
import { clockText } from "./model";

// Shared by the looks of the music player and its list.

/** See-through accent over the card's color, for what has something behind it. */
export const OPAQUE_SOFT =
  "bg-[color-mix(in_srgb,var(--card-accent)_var(--soft),var(--page-card))]";

interface CoverProps {
  song: Song;
  /** Without a picture: an icon, instead of a record. */
  icon?: boolean;
  /** Size and shape. */
  class: string;
}

/** The picture that came with a song. */
export function Cover({ song, icon, class: layout }: CoverProps) {
  const url = useImage(song.cover);
  if (!song.cover && !icon)
    return (
      <span
        class={clsx(
          layout,
          "block flex-none rounded-full bg-[radial-gradient(closest-side,var(--page-card)_0_22%,var(--card-accent)_24%)]",
        )}
      />
    );
  return (
    <span
      class={clsx(
        layout,
        "grid flex-none place-items-center overflow-clip text-(--card-accent) [&>svg]:size-[45%]",
        OPAQUE_SOFT,
        // The current song's row is as strong as OPAQUE_SOFT.
        "in-aria-[current]:bg-[color-mix(in_srgb,var(--card-accent)_var(--press),var(--page-card))]",
      )}
    >
      {url ? (
        <img
          class="block size-full object-cover"
          src={url}
          alt=""
          draggable={false}
        />
      ) : (
        !song.cover && <Icon name="music" />
      )}
    </span>
  );
}

interface RecordProps {
  song: Song;
  on: boolean;
  /** Of the sleeve, px. The record comes out by half of it. */
  side: number;
}

/** A record that comes out of its sleeve, and turns, while the song plays. Turns inside an element with the class "on". */
export const Record = ({ song, on, side }: RecordProps) => (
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
        icon
        class="size-full rounded-lg shadow-[2px_0_0_var(--page-card)]"
      />
    </div>
  </div>
);

interface RowCoverProps {
  song: Song;
  current: boolean;
}

/** The sleeve of a song in a list, with its record if it is the current one. */
export const RowCover = ({ song, current }: RowCoverProps) => (
  <span class="relative h-[34px] w-[50px] flex-none">
    {current && (
      <span class="absolute top-px left-[17px] size-8 rounded-full bg-[radial-gradient(closest-side,var(--page-card)_0_20%,var(--card-accent)_24%)]" />
    )}
    <Cover
      song={song}
      icon
      class="absolute inset-y-0 left-0 w-[34px] rounded-[5px] shadow-[1px_0_0_var(--page-card)]"
    />
  </span>
);

/** Seconds an arrow key moves. */
const KEYS: Partial<Record<string, number>> = {
  ArrowLeft: -5,
  ArrowDown: -5,
  ArrowRight: 5,
  ArrowUp: 5,
};

interface SeekProps {
  song: Song;
  at: number;
  /** A thin line right under the bars of the sound. */
  line?: boolean;
  onSeek: (at: number) => void;
}

export const Seek = ({ song, at, line, onSeek }: SeekProps) => (
  <input
    class={clsx(
      line
        ? "seek-line focus-visible:-outline-offset-5"
        : "seek focus-visible:outline-offset-2",
      "flex-none focus-visible:outline-2 focus-visible:outline-current",
    )}
    type="range"
    min={0}
    max={song.length}
    step="any"
    value={at}
    style={{ "--at": `${(at / song.length) * 100}%` }}
    aria-label="Position in the song"
    aria-valuetext={`${clockText(at)} of ${clockText(song.length)}`}
    // Pressing and holding must not reach the card, which would start editing the page.
    onPointerDown={(e) => e.stopPropagation()}
    onKeyDown={(e) => {
      const by = KEYS[e.key];
      if (!by) return;
      e.preventDefault();
      onSeek(clamp(at + by, 0, song.length));
    }}
    onInput={(e) => onSeek(e.currentTarget.valueAsNumber)}
  />
);

/** Four small bars of different heights, which change while the music plays. They don't follow the sound. */
export const PlayingBars = () => (
  <span
    class="flex h-[0.95em] w-[1.2em] flex-none gap-[0.13em]"
    aria-hidden="true"
  >
    {[0, 1, 2, 3].map((i) => (
      <i key={i} class="sound-bar flex-1 rounded-[1px] bg-(--card-accent)" />
    ))}
  </span>
);
