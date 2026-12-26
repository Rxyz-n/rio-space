// Reads the name, the artist and the picture that an MP3 file starts with: an "ID3v2" tag, https://id3.org.

export interface Tags {
  title: string;
  artist: string;
  picture: { type: string; bytes: Uint8Array<ArrayBuffer> } | null;
}

/** Names of the frames read here; those of version 2.2 have three letters. */
const TITLE = ["TIT2", "TT2"];
const ARTIST = ["TPE1", "TP1"];
const PICTURE = ["APIC", "PIC"];

const ENCODINGS = ["windows-1252", "utf-16", "utf-16be", "utf-8"];

/** A text, whose encoding is a number the file gives. */
function decode(bytes: Uint8Array, encoding: number) {
  // UTF-16 starts with a mark for the order of its bytes, which the decoder doesn't follow.
  const big = encoding === 1 && bytes[0] === 0xfe && bytes[1] === 0xff;
  return new TextDecoder(
    ENCODINGS[big ? 2 : encoding] ?? "windows-1252",
  ).decode(bytes);
}

const number = (bytes: Uint8Array, bits: 7 | 8) =>
  bytes.reduce((n, b) => n * 2 ** bits + b, 0);

/** The file writes FF as FF 00, so that players don't take it for the start of the sound. */
const withoutZeros = (bytes: Uint8Array<ArrayBuffer>) =>
  bytes.filter((b, i) => b !== 0 || bytes[i - 1] !== 0xff);

/** Only the first of several texts, which are separated by zeros. */
const textOf = (body: Uint8Array) =>
  decode(body.subarray(1), body[0]).split("\0")[0].trim();

/** Where the text that starts at `from` ends, and what follows it starts. */
function endOfText(body: Uint8Array, from: number, encoding: number) {
  // UTF-16 ends in two zeros, in the place of a letter.
  const step = encoding === 1 || encoding === 2 ? 2 : 1;
  for (let i = from; i < body.length; i += step)
    if (!body[i] && (step === 1 || !body[i + 1])) return i + step;
  return body.length;
}

function pictureOf(body: Uint8Array<ArrayBuffer>, short: boolean) {
  const encoding = body[0];
  const mimeEnd = short ? 4 : endOfText(body, 1, 0);
  const mime = decode(body.subarray(1, mimeEnd), 0)
    .replace(/\0/g, "")
    .toLowerCase();
  // An address instead of a picture.
  if (mime === "-->") return null;
  // One byte before the description: what the picture is of.
  const bytes = body.slice(endOfText(body, mimeEnd + 1, encoding));
  if (!bytes.length) return null;
  const type = mime.replace(/^image\//, "").replace("jpg", "jpeg") || "jpeg";
  return { type: `image/${type}`, bytes };
}

/** What the file tells about itself: "" and null for what it doesn't. */
export function readTags(file: Uint8Array<ArrayBuffer>): Tags {
  const tags: Tags = { title: "", artist: "", picture: null };
  if (file.length < 10 || decode(file.subarray(0, 3), 0) !== "ID3") return tags;
  const [version, , flags] = file.subarray(3, 6);
  if (version < 2 || version > 4) return tags;
  let data = file.subarray(10, 10 + number(file.subarray(6, 10), 7));
  // Version 2.4 does this frame by frame instead.
  if (flags & 0x80 && version < 4) data = withoutZeros(data);
  let at = 0;
  // An extra header, whose size counts itself in version 2.4 only.
  if (flags & 0x40 && version > 2)
    at =
      version === 4
        ? number(data.subarray(0, 4), 7)
        : 4 + number(data.subarray(0, 4), 8);
  const short = version === 2;
  const head = short ? 6 : 10;
  while (at + head < data.length && data[at]) {
    const name = decode(data.subarray(at, at + (short ? 3 : 4)), 0);
    const size = number(
      data.subarray(at + (short ? 3 : 4), at + (short ? 6 : 8)),
      version === 4 ? 7 : 8,
    );
    const start = at + head;
    let body = data.slice(start, start + size);
    if (version === 4) {
      const format = data[at + 9];
      if (format & 0x02) body = withoutZeros(body);
      // Its size, once more.
      if (format & 0x01) body = body.slice(4);
    }
    at = start + size;
    if (!body.length) continue;
    if (TITLE.includes(name)) tags.title = textOf(body);
    else if (ARTIST.includes(name)) tags.artist = textOf(body);
    else if (PICTURE.includes(name)) tags.picture ??= pictureOf(body, short);
  }
  return tags;
}
