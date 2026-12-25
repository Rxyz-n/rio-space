import { readFlac } from "@/components/widgets/music/flac";
import { readTags } from "@/components/widgets/music/id3";
import {
  FLAT_WAVE,
  nameOfFile,
  waveOf,
} from "@/components/widgets/music/model";
import type { Song } from "@/model/types";
import { newId } from "@/utils";
import { addImage, ICON_SIDE, storeFile } from "./images";
import {
  HIDDEN_PLAYER,
  loadUi,
  onUiChange,
  openPlayer,
  saveUi,
} from "./platform";
import type { Command, Playing, Sound } from "./player";
import { listenNow, NOTHING, onPlaying, placeKey, run } from "./player";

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
  const bytes = new Uint8Array(data);
  const tags = readFlac(bytes) ?? readTags(bytes);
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

// Playing them: one song at a time, in all tabs together. See player.ts.

/** Where a card's music is. */
export interface Place {
  /** Id of the song; "" for the first one. */
  song: string;
  /** Seconds from its start. */
  at: number;
}
const START: Place = { song: "", at: 0 };

/** What the hidden page is asked and what it answers, heard by every tab. */
export type Message =
  | Command
  | { do: "tell" }
  | { do: "listen" }
  | { state: Playing }
  | { sound: Sound };

const channel = new BroadcastChannel("music");
const post = (message: Message) => channel.postMessage(message);

const tab = newId();
let state = NOTHING;
const places = new Map<string, Place>();
const listeners = new Set<() => void>();
const emit = () => {
  for (const fn of listeners) fn();
};

function receive(next: Playing) {
  const { card, song, at, on } = next;
  // Not where it was paused before this tab opened: that is for placeOf to tell.
  if (on || state.card === card) places.set(card, { song, at });
  state = next;
  emit();
}

if (HIDDEN_PLAYER) {
  channel.onmessage = ({ data }: MessageEvent<Message>) => {
    if ("state" in data) receive(data.state);
    else if ("sound" in data) sound = data.sound;
  };
  // Silence if nothing has played for a while: there is no hidden page then.
  post({ do: "tell" });
} else {
  onPlaying((next) => {
    // The other tabs have players of their own.
    if (next.on && !state.on) post({ do: "pause" });
    receive(next);
  });
  channel.onmessage = () => run({ do: "pause" });
}

const send = (command: Command) =>
  HIDDEN_PLAYER ? post(command) : run(command);

/** What the music sounds like right now, for spectrumOf. From the hidden page it comes one frame late. */
export function soundNow(): Sound {
  if (!HIDDEN_PLAYER) return listenNow();
  post({ do: "listen" });
  return sound;
}
let sound: Sound = { notes: new Uint8Array(2048), step: 12 };

/** `resume`: a card not played yet in this tab is where it was left before. */
export function placeOf(card: string, resume: boolean): Place {
  const known = places.get(card);
  if (known) return known;
  const place = resume ? loadUi(placeKey(card), START) : START;
  places.set(card, place);
  return place;
}

export const isPlaying = (card: string) => state.on && state.card === card;
export const hasFailed = (id: string) => state.failed === id;
/** Whether the music was started in this tab. */
export const isStartedHere = () => state.by === tab;

/** Calls `fn` on every change, each second of a song included. Returns a function to stop. */
export function onMusicChange(card: string, resume: boolean, fn: () => void) {
  listeners.add(fn);
  const stop = onUiChange(placeKey(card), () => {
    // Moved in another tab while paused.
    if (!resume || isPlaying(card)) return;
    places.set(card, loadUi(placeKey(card), START));
    fn();
  });
  return () => {
    listeners.delete(fn);
    stop();
  };
}

/** The card played last, for the window of the toolbar's icon. */
const LAST_CARD = "music-card";
export const lastCard = () => loadUi(LAST_CARD, "");

/** Counts what starts or stops the music: only the last one counts once the hidden page has opened. */
let turn = 0;

/** Plays a card's song, one of `songs`; the one that was playing stops, in any card and tab. */
export async function play(
  card: string,
  song: string,
  at: number,
  songs: Song[],
) {
  const mine = ++turn;
  // Going to another song doesn't make it this tab's.
  const by = isPlaying(card) ? state.by : tab;
  saveUi(LAST_CARD, card);
  places.set(card, { song, at });
  if (HIDDEN_PLAYER) {
    // Shown at once: opening the page takes a moment.
    receive({ card, song, at, by, on: true, failed: "" });
    try {
      await openPlayer();
    } catch (err) {
      console.error("Couldn't open the player", err);
      if (mine === turn) receive({ ...state, on: false, failed: song });
      return;
    }
    if (mine !== turn) return;
  }
  // From where it has been moved to meanwhile.
  send({ do: "play", card, song, songs, by, at: placeOf(card, false).at });
}

export function pause() {
  turn++;
  // Here too: Chrome may have closed the hidden page.
  if (HIDDEN_PLAYER) receive({ ...state, on: false });
  send({ do: "pause" });
}

/** Moves a card's music, without starting or stopping it. */
export function seek(card: string, song: string, at: number) {
  places.set(card, { song, at });
  saveUi(placeKey(card), { song, at });
  send({ do: "seek", card, song, at });
  emit();
}

/** Tells which songs follow, when a card's songs have changed. */
export const setSongs = (card: string, songs: Song[]) =>
  send({ do: "songs", card, songs });
