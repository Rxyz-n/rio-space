// Reads the name, the artist and the picture of a FLAC file, from the blocks before its sound: https://www.rfc-editor.org/rfc/rfc9639.
import type { Tags } from "./id3";

const COMMENTS = 4;
const PICTURE = 6;

const decode = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
const number = (bytes: Uint8Array) => bytes.reduce((n, b) => n * 256 + b, 0);

/** Reads a block from its start, part by part. */
function reader(body: Uint8Array<ArrayBuffer>) {
  let at = 0;
  const take = (size: number) => {
    at += size;
    return body.slice(at - size, at);
  };
  return {
    take,
    big: () => number(take(4)),
    /** Comments have their numbers the other way round. */
    little: () => number(take(4).reverse()),
    ended: () => at >= body.length,
  };
}

/** Texts like "ARTIST=Mochi". Only the first of several artists. */
function readComments(body: Uint8Array<ArrayBuffer>, tags: Tags) {
  const { take, little, ended } = reader(body);
  // The program that made the file.
  take(little());
  for (let left = little(); left > 0 && !ended(); left--) {
    const text = decode(take(little()));
    const split = text.indexOf("=");
    const name = text.slice(0, split).toUpperCase();
    const value = text.slice(split + 1).trim();
    if (name === "TITLE") tags.title ||= value;
    else if (name === "ARTIST") tags.artist ||= value;
  }
}

function pictureOf(body: Uint8Array<ArrayBuffer>): Tags["picture"] {
  const { take, big } = reader(body);
  // What the picture is of.
  take(4);
  const type = decode(take(big()));
  // Its description, then its size and colors.
  take(big());
  take(16);
  const bytes = take(big());
  // An address instead of a picture.
  return type === "-->" || !bytes.length ? null : { type, bytes };
}

/** What the file tells about itself: "" and null for what it doesn't. Returns null if it isn't a FLAC file. */
export function readFlac(file: Uint8Array<ArrayBuffer>): Tags | null {
  if (decode(file.subarray(0, 4)) !== "fLaC") return null;
  const tags: Tags = { title: "", artist: "", picture: null };
  let at = 4;
  let last = false;
  while (!last && at + 4 < file.length) {
    last = file[at] >= 128;
    const type = file[at] % 128;
    const start = at + 4;
    at = start + number(file.subarray(at + 1, start));
    if (type === COMMENTS) readComments(file.slice(start, at), tags);
    else if (type === PICTURE)
      tags.picture ??= pictureOf(file.slice(start, at));
  }
  return tags;
}
