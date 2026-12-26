import type { Size } from "@/components/widgets/pictures/model";
import { FRAMES } from "@/model/frames";
import { RIO } from "@/model/rio";
import type { Border, Four } from "@/model/types";
import { newId, svgUrl } from "@/utils";
import { roundFrame } from "@/utils/frame";

// Images live in IndexedDB and the layout only keeps their ids, so typing one character in a note doesn't rewrite the images. Songs are kept with them, see music.ts: what nothing uses is cleaned up the same way.

const STORE = "images";
/** Longest side, enough for a 4K screen. */
const MAX_SIDE = 3840;
/** The same for a picture in a card, where many can show at once. */
export const CARD_SIDE = 1920;
/** The same for an icon. */
export const ICON_SIDE = 512;
/** Heaviest sticker. Under KEEP_BYTES, so stickers are kept as they are. */
export const STICKER_BYTES = 500_000;
/** Images lighter than this and not too large are kept as is. */
const KEEP_BYTES = 2_000_000;
/** Heaviest animated image: these can't be made smaller without losing their motion. */
const MAX_ANIMATED = 20_000_000;
/** Web Lock every open tab shares, so a tab can tell whether it is the only one. */
const LOCK = "images";

let db: Promise<IDBDatabase> | undefined;
const open = () =>
  (db ??= new Promise((resolve, reject) => {
    const req = indexedDB.open("rio-space", 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));

async function run<T>(
  mode: IDBTransactionMode,
  op: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const tx = (await open()).transaction(STORE, mode);
  const req = op(tx.objectStore(STORE));
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error);
  });
}

/** Resolves once other tabs can't clean up: an image is stored before the layout that uses it is saved. */
let sharing: Promise<void> = Promise.resolve();

/** Runs `clean` if no other tab is open, since one may still need unused images to undo. Then keeps later tabs from cleaning up until this one closes. */
export function shareImages(clean: () => Promise<void>) {
  sharing = navigator.locks
    .request(LOCK, { ifAvailable: true }, (lock) =>
      lock ? clean() : undefined,
    )
    .catch((err) => console.error("Couldn't clean up unused images", err))
    .then(
      () =>
        new Promise((resolve, reject) => {
          navigator.locks
            .request(LOCK, { mode: "shared" }, () => {
              resolve();
              // Never ends: the browser releases the lock when the tab closes.
              return new Promise(() => {});
            })
            .catch(reject);
        }),
    );
}

/** Addresses of the images loaded so far, as blob: URLs. */
const urls = new Map<string, string>();

/** Address of an image; '' until it has loaded. */
export const imageUrl = (id: string) => urls.get(id) ?? "";

/** The text of the SVG images loaded so far, whose colors a sticker can change and whose corners a border rounds. */
const texts = new Map<string, string>();

/** Text of an SVG image, once it has loaded; '' for other images. */
export const svgText = (id: string) => texts.get(id) ?? "";

/** Names of the images from the computer loaded so far. */
const names = new Map<string, string>();

/** Name of an image from the computer, from its file, once it has loaded. */
export const imageName = (id: string) => names.get(id) || "Your image";

/** Keeps the address of an image, and before it its name and the text of an SVG, so they are there as soon as the image is. */
async function keep(id: string, blob: Blob) {
  // Images were stored without a name at first.
  if (blob instanceof File) names.set(id, blob.name.replace(/\.[^.]+$/, ""));
  if (blob.type === "image/svg+xml") texts.set(id, await blob.text());
  urls.set(id, URL.createObjectURL(await toShow(blob)));
}

/** Images being loaded: several cards may ask for one at once. */
const loads = new Map<string, Promise<void>>();

export function loadImage(id: string): Promise<void> {
  const load = loads.get(id) ?? read(id).finally(() => loads.delete(id));
  loads.set(id, load);
  return load;
}

async function read(id: string) {
  if (urls.has(id)) return;
  try {
    const ofApp = (FRAMES.get(id) ?? RIO.get(id))?.url;
    const blob = ofApp ? await (await fetch(ofApp)).blob() : await readFile(id);
    if (blob) await keep(id, blob);
  } catch (err) {
    console.error("Couldn't read the image", err);
  }
}

/** A stored file, or undefined if it is gone. */
export const readFile = (id: string) =>
  run<Blob | undefined>("readonly", (s) => s.get(id));

/** Stores a file and returns its id. */
export async function storeFile(blob: Blob): Promise<string> {
  const id = newId();
  await sharing;
  await run("readwrite", (s) => s.put(blob, id));
  return id;
}

/** Loads images before the page renders, so the background doesn't appear late. */
export const preload = (ids: string[]) => Promise.all(ids.map(loadImage));

/** The picture of a frame to show for a border, and the border to draw it with. `radius`: rounds the frame's lines like the card; null leaves them as they are in the file. `url`: '' until the image has loaded. */
export function framePicture(border: Border, radius: Four | null) {
  const round = radius && roundFrame(svgText(border.image), border, radius);
  return round
    ? {
        url: svgUrl(round.svg),
        border: round.border,
      }
    : { url: imageUrl(border.image), border };
}

/** Resolves once the picture of a frame can be drawn at once. */
export async function decodeFrame(url: string) {
  const img = new Image();
  img.src = url;
  await img.decode();
}

const decoded = new Set<string>();

/** Whether decodeImages is done with this image. */
export const isDecoded = (id: string) => decoded.has(id);

/** Resolves once these images can be drawn in the same frame as the rest of the page. */
export const decodeImages = (ids: string[]) =>
  Promise.allSettled(
    ids.map(async (id) => {
      const img = new Image();
      img.src = imageUrl(id);
      await img.decode();
      decoded.add(id);
    }),
  );

/** Size of an image in px, once it can be drawn at once. 0 × 0 when it can't be read. */
export async function imageSize(id: string): Promise<Size> {
  await loadImage(id);
  const img = new Image();
  img.src = imageUrl(id);
  await img.decode().catch(() => {});
  return { w: img.naturalWidth, h: img.naturalHeight };
}

/** Whether an image moves, like most GIFs. */
async function isAnimated(blob: Blob): Promise<boolean> {
  try {
    const decoder = new ImageDecoder({
      data: await blob.arrayBuffer(),
      type: blob.type,
    });
    // Both: the data can be complete before the tracks are known.
    await Promise.all([decoder.tracks.ready, decoder.completed]);
    // Not the track's own `animated`, which is also true for some GIFs of a single frame.
    const frames = decoder.tracks.selectedTrack?.frameCount ?? 1;
    decoder.close();
    return frames > 1;
  } catch {
    // A type it can't read, like SVG.
    return false;
  }
}

/** An image as it should be shown: when the computer is set to reduce motion, only the first frame of an animated one. */
async function toShow(blob: Blob): Promise<Blob> {
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) return blob;
  if (!(await isAnimated(blob))) return blob;
  const frame = await createImageBitmap(blob);
  return draw(frame, frame.width, frame.height);
}

function draw(image: CanvasImageSource, w: number, h: number): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(image, 0, 0, w, h);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("toBlob"))),
      "image/webp",
      0.85,
    ),
  );
}

/** null for an animated image that is too heavy to keep. */
async function shrink(file: File, maxSide: number): Promise<Blob | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(
      1,
      maxSide / Math.max(img.naturalWidth, img.naturalHeight),
    );
    const asIs = () => new Blob([file], { type: file.type });
    if (k === 1 && file.size <= KEEP_BYTES) return asIs();
    if (await isAnimated(file))
      return file.size <= MAX_ANIMATED ? asIs() : null;
    return await draw(
      img,
      Math.max(1, Math.round(img.naturalWidth * k)),
      Math.max(1, Math.round(img.naturalHeight * k)),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Stores an image and returns its id. Thrown errors carry a message to show the user. `maxBytes`: for a sticker, heavier files are refused, the others kept as they are. */
export async function addImage(
  file: File,
  maxSide = MAX_SIDE,
  maxBytes?: number,
): Promise<string> {
  if (maxBytes !== undefined && file.size > maxBytes)
    throw new Error(`Stickers can be up to ${maxBytes / 1000} KB.`);
  // Still read, so a broken file isn't kept. A sticker is lighter than KEEP_BYTES, so at any size it is kept as is.
  const blob = await shrink(
    file,
    maxBytes === undefined ? maxSide : Number.POSITIVE_INFINITY,
  ).catch(() => {
    throw new Error("Couldn't read this image file.");
  });
  if (!blob) throw new Error("Moving images can be up to 20 MB.");
  const named = new File([blob], file.name, { type: blob.type });
  const id = await storeFile(named).catch((err) => {
    console.error(err);
    throw new Error("Couldn't save the image. The disk may be full.");
  });
  await keep(id, named);
  return id;
}

/** Deletes every image except these. */
export async function removeUnused(used: string[]) {
  const ids = (await run("readonly", (s) => s.getAllKeys())) as string[];
  for (const id of ids)
    if (!used.includes(id)) await run("readwrite", (s) => s.delete(id));
}
