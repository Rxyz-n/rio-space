import { useEffect, useState } from "preact/hooks";

import type { CardOf } from "@/model/types";
import {
  hasFailed,
  isPlaying,
  onMusicChange,
  pause,
  placeOf,
  play,
  seek,
} from "@/services/music";

/** Back goes to the start of the song instead, once this many seconds of it have played. */
const RESTART = 3;

/** A card's music: its current song and where it is. There must be at least one song for the functions. */
export function useMusic({ id, data }: CardOf<"music">) {
  const { songs, resume } = data;
  const [, redraw] = useState(0);
  const place = placeOf(id, resume);
  const found = songs.findIndex((s) => s.id === place.song);
  const index = Math.max(0, found);
  const song = songs.at(index);
  const on = isPlaying(id);
  const at = found < 0 ? 0 : Math.min(place.at, song?.length ?? 0);

  /** Another song from its start, by its position in the list, which goes round. */
  const go = (to: number, playing = on) => {
    const next = songs[(to + songs.length) % songs.length].id;
    if (playing) play(id, next, 0);
    else seek(id, next, 0);
  };
  useEffect(() =>
    onMusicChange(id, resume, (ended) =>
      ended ? go(index + 1, true) : redraw((n) => n + 1),
    ),
  );
  // The song that plays was deleted, or its widget.
  const gone = on && found < 0;
  useEffect(() => {
    if (gone) song ? play(id, song.id, 0) : pause();
  }, [gone]);
  useEffect(
    () => () => {
      if (isPlaying(id)) pause();
    },
    [id],
  );

  return {
    song,
    index,
    at,
    on,
    failed: !!song && hasFailed(song.id),
    toggle: () => (on ? pause() : play(id, song!.id, at)),
    next: () => go(index + 1),
    back: () => (at > RESTART ? seek(id, song!.id, 0) : go(index - 1)),
    pick: (to: number) => go(to, true),
    seek: (to: number) => seek(id, song!.id, to),
    /** Call before deleting a song: the next one takes its place. */
    leave: (gone: number) =>
      gone === index && songs.length > 1 && go(index + 1),
  };
}
