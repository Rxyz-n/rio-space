import { useEffect, useRef, useState } from "preact/hooks";

import type { CardOf } from "@/model/types";
import {
  hasFailed,
  isPlaying,
  isStartedHere,
  onMusicChange,
  pause,
  placeOf,
  play,
  seek,
  setSongs,
} from "@/services/music";
import { RESTART } from "@/services/player";
import { getDoc, getPage, getPages } from "@/store";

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

  const start = (song: string, at: number) => play(id, song, at, songs);
  /** Another song from its start, by its position in the list, which goes round. */
  const go = (to: number, playing = on) => {
    const next = songs[(to + songs.length) % songs.length].id;
    if (playing) start(next, 0);
    else seek(id, next, 0);
  };
  useEffect(
    () => onMusicChange(id, resume, () => redraw((n) => n + 1)),
    [id, resume],
  );
  useEffect(() => setSongs(id, songs), [songs]);
  /** The last song found here: one never seen was just added in another tab. */
  const seen = useRef("");
  if (found >= 0) seen.current = place.song;
  // The song that plays was deleted.
  const gone = on && found < 0 && seen.current === place.song;
  useEffect(() => {
    if (gone) song ? start(song.id, 0) : pause();
  }, [gone]);

  return {
    song,
    index,
    at,
    on,
    failed: !!song && hasFailed(song.id),
    toggle: () => (on ? pause() : start(song!.id, at)),
    next: () => go(index + 1),
    back: () => (at > RESTART ? seek(id, song!.id, 0) : go(index - 1)),
    pick: (to: number) => go(to, true),
    seek: (to: number) => seek(id, song!.id, to),
    /** Call before deleting a song: the next one takes its place. */
    leave: (gone: number) =>
      gone === index && songs.length > 1 && go(index + 1),
  };
}

/** Stops a card's music when its widget goes away: with its tab or page too, unless it plays in the background. */
export function useMusicEnd({ id, data }: CardOf<"music">) {
  const { background } = data;
  // Changing it must not stop the music.
  const stays = useRef(background);
  stays.current = background;
  useEffect(() => {
    const page = getPage();
    return () => {
      const here = getPage() === page;
      // Only drawn elsewhere: it went into a Group or out of it.
      if (here && getDoc().cards.some((c) => c.id === id && c.type === "music"))
        return;
      // Only the card itself is gone when its page still shows; or its whole page was deleted.
      const deleted = here || !getPages().some((p) => p.id === page);
      if (isPlaying(id) && (deleted || (!stays.current && isStartedHere())))
        pause();
    };
  }, [id]);
  useEffect(() => {
    if (background) return;
    const stop = () => isPlaying(id) && isStartedHere() && pause();
    addEventListener("pagehide", stop);
    return () => removeEventListener("pagehide", stop);
  }, [id, background]);
}
