import type { Song } from "@/model/types";
import { readFile } from "./images";
import { saveUi } from "./platform";

// What makes the sound: one song at a time. In the extension it runs in a hidden page (see player.ts in src), for music to go on without the tab; on the web in the tab itself. Everything else goes through music.ts.

/** What plays, or played last. */
export interface Playing {
  card: string;
  /** Id of the song. */
  song: string;
  /** Seconds from its start. */
  at: number;
  /** Whether it plays, or will as soon as it is read from the disk. */
  on: boolean;
  /** Id of a song that couldn't be played. */
  failed: string;
  /** The tab it was started in. */
  by: string;
}
export const NOTHING: Playing = {
  card: "",
  song: "",
  at: 0,
  on: false,
  failed: "",
  by: "",
};

export type Command =
  | {
      do: "play";
      card: string;
      song: string;
      at: number;
      /** The card's songs: the next one starts by itself. */
      songs: Song[];
      by: string;
    }
  | { do: "pause" }
  | { do: "seek"; card: string; song: string; at: number }
  /** The card's songs have changed. */
  | { do: "songs"; card: string; songs: Song[] };

/** Back goes to the start of the song instead, once this many seconds of it have played. */
export const RESTART = 3;

/** Where a card's music is saved: see loadUi. */
export const placeKey = (card: string) => `music.${card}`;

const audio = new Audio();
let state = NOTHING;
let songs: Song[] = [];
/** Id of the song in `audio`; "" while the next one is read from the disk. */
let loaded = "";
/** Counts calls to play, so only the last one takes effect. */
let turn = 0;
let onChange = (_: Playing) => {};

export const playing = () => state;

/** Calls `fn` on every change, each second of a song included. */
export function onPlaying(fn: (state: Playing) => void) {
  onChange = fn;
}

function set(next: Partial<Playing>) {
  const before = state.song;
  state = { ...state, ...next };
  if (state.song !== before) showSong();
  if (next.at !== undefined)
    saveUi(placeKey(state.card), { song: state.song, at: state.at });
  onChange(state);
}

/** Address of the picture that Chrome shows. */
let picture = "";

/** Tells Chrome's own media controls, and the system's, which song it is. */
async function showSong() {
  const song = songs.find((s) => s.id === state.song);
  if (!song) return;
  const file = song.cover
    ? await readFile(song.cover).catch(() => undefined)
    : undefined;
  // Another one was chosen meanwhile.
  if (state.song !== song.id) return;
  URL.revokeObjectURL(picture);
  picture = file ? URL.createObjectURL(file) : "";
  navigator.mediaSession.metadata = new MediaMetadata({
    title: song.name,
    artist: song.artist,
    artwork: picture ? [{ src: picture }] : [],
  });
}

function fail(err: unknown) {
  console.error("Couldn't play the song", err);
  loaded = "";
  set({ on: false, failed: state.song });
}

async function play(card: string, song: string, at: number, by: string) {
  const mine = ++turn;
  set({ card, song, at, by, on: true, failed: "" });
  if (loaded !== song) {
    loaded = "";
    audio.pause();
    const file = await readFile(song).catch(() => undefined);
    if (mine !== turn) return;
    if (!file) return fail("its file is gone");
    URL.revokeObjectURL(audio.src);
    audio.src = URL.createObjectURL(file);
    loaded = song;
  }
  // It may have been moved or paused while the file was read.
  if (audio.currentTime !== state.at) audio.currentTime = state.at;
  if (state.on)
    audio.play().catch((err) => {
      // Paused, or another song chosen, before it started.
      if (err.name !== "AbortError") fail(err);
    });
}

export function run(c: Command) {
  if (c.do === "play") {
    songs = c.songs;
    play(c.card, c.song, c.at, c.by);
  } else if (c.do === "pause") {
    set({ on: false });
    audio.pause();
  } else if (c.card !== state.card) return;
  else if (c.do === "songs") songs = c.songs;
  else {
    // Another song, while paused, is only read once it plays.
    if (loaded === c.song) audio.currentTime = c.at;
    else loaded = "";
    set({ song: c.song, at: c.at });
  }
}

audio.ontimeupdate = () => {
  // Also fires for the song before, and before the new one has gone to its place.
  if (!loaded || !audio.readyState) return;
  const at = audio.currentTime;
  if (Math.floor(at) === Math.floor(state.at) && !audio.paused) return;
  set({ at });
};
audio.onplay = () => {
  listening?.context.resume();
  set({ on: true });
};
audio.onpause = () => {
  // Or it would keep the speakers busy, and the computer awake.
  listening?.context.suspend();
  if (!loaded || audio.ended) return;
  set({ on: false });
};
/** The song that many places further in the list, which goes round. */
const songAfter = (step: number) => {
  const at = songs.findIndex((s) => s.id === state.song);
  // The same one once the list has been emptied.
  return songs.at((at + step) % songs.length)?.id ?? state.song;
};
audio.onended = () => play(state.card, songAfter(1), 0, state.by);
audio.onerror = () => loaded && fail(audio.error);

// The keyboard's media keys and the buttons of Chrome's media controls, which do the same as those of the widget.
function skip(step: number) {
  const { card, song, at, on, by } = state;
  const next = step < 0 && at > RESTART ? song : songAfter(step);
  if (on) play(card, next, 0, by);
  else run({ do: "seek", card, song: next, at: 0 });
}
const keys = navigator.mediaSession;
keys.setActionHandler("previoustrack", () => skip(-1));
keys.setActionHandler("nexttrack", () => skip(1));
// Chrome's own would go on with the sound of the song before, if another one was chosen while paused.
keys.setActionHandler("play", () => {
  play(state.card, state.song, state.at, state.by);
});
keys.setActionHandler("pause", () => run({ do: "pause" }));

/** Only made for the look that needs it: from then on the sound goes through it. */
let listening:
  | {
      context: AudioContext;
      analyser: AnalyserNode;
      notes: Uint8Array<ArrayBuffer>;
    }
  | undefined;

/** How loud each note is, from 0 to 255, and how far apart they are, Hz. */
export interface Sound {
  notes: Uint8Array;
  step: number;
}

/** What the music sounds like right now. */
export function listenNow(): Sound {
  if (!listening) {
    const context = new AudioContext();
    const analyser = new AnalyserNode(context, {
      fftSize: 4096,
      smoothingTimeConstant: 0.78,
      minDecibels: -78,
      maxDecibels: -18,
    });
    context
      .createMediaElementSource(audio)
      .connect(analyser)
      .connect(context.destination);
    const notes = new Uint8Array(analyser.frequencyBinCount);
    listening = { context, analyser, notes };
  }
  const { context, analyser, notes } = listening;
  analyser.getByteFrequencyData(notes);
  return { notes, step: context.sampleRate / analyser.fftSize };
}
