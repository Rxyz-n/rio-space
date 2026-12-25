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
      /** Ids of the card's songs: the next one starts by itself. */
      songs: string[];
      by: string;
    }
  | { do: "pause" }
  | { do: "seek"; card: string; song: string; at: number }
  /** The card's songs have changed. */
  | { do: "songs"; card: string; songs: string[] };

/** Where a card's music is saved: see loadUi. */
export const placeKey = (card: string) => `music.${card}`;

const audio = new Audio();
let state = NOTHING;
let songs: string[] = [];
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
  state = { ...state, ...next };
  if (next.at !== undefined)
    saveUi(placeKey(state.card), { song: state.song, at: state.at });
  onChange(state);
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
// Also from the keyboard's media keys and Chrome's own media controls.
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
audio.onended = () => {
  const next = songs[(songs.indexOf(state.song) + 1) % songs.length];
  play(state.card, next, 0, state.by);
};
audio.onerror = () => loaded && fail(audio.error);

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
