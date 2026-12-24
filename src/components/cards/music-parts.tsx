import { useImage } from "@/hooks/use-image";
import { barsOf, clockText } from "@/model/music";
import type { Song } from "@/model/types";
import { clsx } from "@/utils";

// Shared by the looks of the music player and its list.

/** See-through accent over the card's color, for what has something behind it. */
export const OPAQUE_SOFT =
  "bg-[color-mix(in_srgb,var(--card-accent)_var(--soft),var(--page-card))]";

interface BarsProps {
  wave: number[];
  count: number;
  /** How much of the song has played, from 0 to 1. */
  played?: number;
  /** Height and gap. */
  class: string;
}

/** The wave of a song, in the accent color up to where it is. */
export const Bars = ({ wave, count, played = 0, class: layout }: BarsProps) => (
  <span class={clsx("flex items-center", layout)} aria-hidden="true">
    {barsOf(wave, count).map((n, i) => (
      <i
        key={i}
        class={clsx(
          "flex-1 rounded-[2px]",
          (i + 0.5) / count < played
            ? "bg-(--card-accent)"
            : "bg-(--card-accent)/(--soft)",
        )}
        style={{ height: `${Math.max(8, n)}%` }}
      />
    ))}
  </span>
);

interface CoverProps {
  song: Song;
  /** Without a picture: this many bars of the song's wave, instead of a record. */
  bars?: number;
  /** Size and shape. */
  class: string;
}

/** The picture that came with a song. */
export function Cover({ song, bars, class: layout }: CoverProps) {
  const url = useImage(song.cover);
  if (!song.cover && !bars)
    return (
      <span
        class={clsx(
          layout,
          "block flex-none rounded-full bg-[radial-gradient(closest-side,var(--page-card)_0_22%,var(--card-accent)_24%)]",
        )}
      />
    );
  return (
    <span class={clsx(layout, "block flex-none overflow-clip", OPAQUE_SOFT)}>
      {url ? (
        <img
          class="block size-full object-cover"
          src={url}
          alt=""
          draggable={false}
        />
      ) : (
        !song.cover && (
          <Bars
            wave={song.wave}
            count={bars!}
            played={1}
            class="mx-[14%] h-full gap-[4%] [&>i]:max-h-[62%]"
          />
        )
      )}
    </span>
  );
}

interface SeekProps {
  song: Song;
  at: number;
  /** Over the wave, which shows where the song is, instead of a bar of its own. */
  over?: boolean;
  onSeek: (at: number) => void;
}

export const Seek = ({ song, at, over, onSeek }: SeekProps) => (
  <input
    class={
      over
        ? "seek-over"
        : "seek flex-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
    }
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
