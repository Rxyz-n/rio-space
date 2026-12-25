import { readTags } from "@/components/widgets/music/id3";
import {
  FLAT_WAVE,
  nameOfFile,
  waveOf,
} from "@/components/widgets/music/model";
import type { Song } from "@/model/types";
import { addImage, ICON_SIDE, readFile, storeFile } from "./images";
import { loadUi, onUiChange, saveUi } from "./platform";

// Adding songs.

/** Longer songs aren't measured: all of their sound would have to be in memory at once. In seconds. */
const LONG = 20 * 60;

/** Length of a sound in seconds. Rejects if the browser can't play it. */
function lengthOf(file: Blob): Promise<number> {
  const url = URL.createObjectURL(file);
  const sound = new Audio();
  return new Promise<number>((resolve, reject) => {
    sound.onloadedmetadata = () => resolve(sound.duration);
    sound.onerror = () => reject(sound.error);
    sound.src = url;
  }).finally(() => URL.revokeObjectURL(url));
}

/** Stores a sound file, with the picture in it, and measures its wave. Thrown errors carry a message to show the user. */
export async function addSong(file: File): Promise<Song> {
  const { tags, length, wave } = await read(file).catch((err) => {
    console.error(err);
    throw new Error("Couldn't read this sound file.");
  });
  const { title, artist, picture } = tags;
  // A song is still worth having when its picture is broken.
  const cover = picture
    ? await addImage(
        new File([picture.bytes], "cover", { type: picture.type }),
        ICON_SIDE,
      ).catch(() => "")
    : "";
  const id = await storeFile(new Blob([file], { type: file.type })).catch(
    (err) => {
      console.error(err);
      throw new Error("Couldn't save the song. The disk may be full.");
    },
  );
  const name = title || nameOfFile(file.name);
  return { id, name, artist, length, cover, wave };
}

async function read(file: File) {
  const length = await lengthOf(file);
  const data = await file.arrayBuffer();
  const tags = readTags(new Uint8Array(data));
  // Some files don't tell their length.
  if (Number.isFinite(length) && length > LONG)
    return { tags, length, wave: FLAT_WAVE };
  // At a low rate, which is enough for the wave and takes less memory.
  const context = new OfflineAudioContext(1, 1, 8000);
  const sound = await context.decodeAudioData(data);
  const channels = Array.from({ length: sound.numberOfChannels }, (_, i) =>
    sound.getChannelData(i),
  );
  return {
    tags,
    length: Number.isFinite(length) ? length : sound.duration,
    wave: waveOf(channels),
  };
}

// Playing them: one song at a time, in one tab.

/** Where a card's music is. */
export interface Place {
  /** Id of the song; "" for the first one. */
  song: string;
  /** Seconds from its start. */
  at: number;
}
const START: Place = { song: "", at: 0 };

const audio = new Audio();
/** The card whose song is in `audio`, or on its way there. */
let owner = "";
let song = "";
/** Whether the song has been read from the disk and is in `audio`. */
let ready = false;
/** Whether it plays, or will as soon as it is ready. */
let on = false;
/** Id of a song that couldn't be played. */
let failed = "";

/** Only made for the look that needs it: from then on the sound goes through it. */
let listening:
  | {
      context: AudioContext;
      analyser: AnalyserNode;
      notes: Uint8Array<ArrayBuffer>;
    }
  | undefined;

/** What the music sounds like right now, for spectrumOf. */
export function soundNow() {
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

const places = new Map<string, Place>();
const keyOf = (card: string) => `music.${card}`;

type Listener = (ended: boolean) => void;
const listeners = new Set<Listener>();
const emit = (ended = false) => {
  for (const fn of listeners) fn(ended);
};

/** Tells the other tabs that this one plays, so that they stop. */
const tabs = new BroadcastChannel("music");
tabs.onmessage = () => pause();

/** `resume`: a card not played yet in this tab is where the last tab left it. */
export function placeOf(card: string, resume: boolean): Place {
  const known = places.get(card);
  if (known) return known;
  const place = resume ? loadUi(keyOf(card), START) : START;
  places.set(card, place);
  return place;
}

function setPlace(card: string, place: Place) {
  places.set(card, place);
  saveUi(keyOf(card), place);
}

export const isPlaying = (card: string) => on && owner === card;
export const hasFailed = (id: string) => failed === id;

/** Calls `fn` on every change, each second of a song included; `ended`: the card's song is over. Returns a function to stop. */
export function onMusicChange(card: string, resume: boolean, fn: Listener) {
  const listen: Listener = (ended) => fn(ended && owner === card);
  listeners.add(listen);
  const stop = onUiChange(keyOf(card), () => {
    // Another tab went on with it.
    if (!resume || isPlaying(card)) return;
    places.set(card, loadUi(keyOf(card), START));
    fn(false);
  });
  return () => {
    listeners.delete(listen);
    stop();
  };
}

function fail(err: unknown) {
  console.error("Couldn't play the song", err);
  failed = song;
  song = "";
  on = false;
  emit();
}

/** Plays a card's song; the one that was playing stops, in any card and tab. */
export async function play(card: string, id: string, at: number) {
  setPlace(card, { song: id, at });
  on = true;
  failed = "";
  owner = card;
  tabs.postMessage("play");
  if (song !== id) {
    song = id;
    ready = false;
    audio.pause();
    emit();
    const file = await readFile(id).catch(() => undefined);
    // Another one was chosen meanwhile.
    if (song !== id) return;
    if (!file) return fail("its file is gone");
    URL.revokeObjectURL(audio.src);
    audio.src = URL.createObjectURL(file);
    ready = true;
  }
  if (!ready) return emit();
  // Again from its place: it may have been moved while the file was read.
  const from = placeOf(owner, false).at;
  if (audio.currentTime !== from) audio.currentTime = from;
  emit();
  if (on)
    audio.play().catch((err) => {
      // Paused, or another song chosen, before it started.
      if (err.name !== "AbortError") fail(err);
    });
}

export function pause() {
  on = false;
  audio.pause();
  emit();
}

/** Moves a card's music, without starting or stopping it. */
export function seek(card: string, id: string, at: number) {
  setPlace(card, { song: id, at });
  if (owner === card && song === id && ready) audio.currentTime = at;
  emit();
}

audio.ontimeupdate = () => {
  // Also fires for the song before, and before the new one has gone to its place.
  if (!ready || !audio.readyState) return;
  const before = placeOf(owner, false).at;
  const at = audio.currentTime;
  if (Math.floor(at) === Math.floor(before) && !audio.paused) return;
  setPlace(owner, { song, at });
  emit();
};
// Also from the keyboard's media keys and Chrome's own media controls.
audio.onplay = () => {
  listening?.context.resume();
  on = true;
  tabs.postMessage("play");
  emit();
};
audio.onpause = () => {
  // Or it would keep the speakers busy, and the computer awake.
  listening?.context.suspend();
  if (!ready || audio.ended) return;
  on = false;
  emit();
};
audio.onended = () => emit(true);
audio.onerror = () => ready && fail(audio.error);
