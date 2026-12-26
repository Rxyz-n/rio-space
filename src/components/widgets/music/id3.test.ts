import { describe, expect, it } from "vitest";

import { readTags } from "./id3";

const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0));
const utf8 = (text: string) => [...new TextEncoder().encode(text)];
const utf16 = (text: string) => [
  0xff,
  0xfe,
  ...ascii(text).flatMap((c) => [c & 255, c >> 8]),
];
const bytes = (n: number, bits: number) =>
  [3, 2, 1, 0].map((i) => Math.floor(n / 2 ** (i * bits)) % 2 ** bits);

const frame = (name: string, body: number[], bits = 8) => [
  ...ascii(name),
  ...bytes(body.length, bits),
  0,
  0,
  ...body,
];
/** A file with this tag, then some sound. */
const file = (version: number, body: number[], flags = 0) =>
  new Uint8Array([
    ...ascii("ID3"),
    version,
    0,
    flags,
    ...bytes(body.length, 7),
    ...body,
    0xff,
    0xfb,
    0x90,
  ]);

const PNG = [0x89, 0x50, 0x4e, 0x47, 0, 0xff, 7];

describe("readTags", () => {
  it("reads UTF-16 in either order of bytes", () => {
    const song = [0xfe, 0xff, ...ascii("Song").flatMap((c) => [0, c])];
    expect(readTags(file(3, frame("TIT2", [1, ...song])))?.title).toBe("Song");
  });

  it("reads version 2.3, with a description of the picture in UTF-16", () => {
    const tags = readTags(
      file(3, [
        ...frame("TALB", [0, ...ascii("Album")]),
        ...frame("TIT2", [1, ...utf16("Đà Lạt"), 0, 0]),
        ...frame("TPE1", [0, ...ascii("Caf\xe9")]),
        ...frame("APIC", [
          1,
          ...ascii("image/png\0"),
          3,
          ...utf16("Āb"),
          0,
          0,
          ...PNG,
        ]),
        ...Array(20).fill(0),
      ]),
    );
    expect(tags.title).toBe("Đà Lạt");
    expect(tags.artist).toBe("Café");
    expect(tags.picture!.type).toBe("image/png");
    expect([...tags.picture!.bytes]).toEqual(PNG);
  });

  it("reads version 2.4: UTF-8, several artists, sizes of 7 bits a byte", () => {
    const long = "Đêm ".repeat(60).trim();
    const tags = readTags(
      file(4, [
        ...frame("TIT2", [3, ...utf8(long)], 7),
        ...frame("TPE1", [3, ...utf8("Một\0Hai")], 7),
      ]),
    );
    expect(tags).toEqual({ title: long, artist: "Một", picture: null });
  });

  it("reads version 2.2, whose names and sizes are shorter", () => {
    const short = (name: string, body: number[]) => [
      ...ascii(name),
      ...bytes(body.length, 8).slice(1),
      ...body,
    ];
    const tags = readTags(
      file(2, [
        ...short("TT2", [0, ...ascii("Old")]),
        ...short("PIC", [0, ...ascii("JPG"), 3, 0, ...PNG]),
      ]),
    );
    expect(tags.title).toBe("Old");
    expect(tags.picture!.type).toBe("image/jpeg");
    expect([...tags.picture!.bytes]).toEqual(PNG);
  });

  it("takes out the zeros written after FF", () => {
    const picture = [0, ...ascii("image/jpeg\0"), 3, 0, 0xff, 0, 0xd8];
    const tags = readTags(file(3, frame("APIC", picture), 0x80));
    expect([...tags.picture!.bytes]).toEqual([0xff, 0xd8]);
  });

  it("has nothing for files without a tag, or cut short", () => {
    const none = { title: "", artist: "", picture: null };
    expect(readTags(new Uint8Array(ascii("RIFF....WAVEfmt ")))).toEqual(none);
    expect(readTags(new Uint8Array())).toEqual(none);
    const cut = file(3, frame("APIC", [0, ...ascii("image/png\0"), 3, 0]));
    expect(readTags(cut)).toEqual(none);
    expect(readTags(cut.slice(0, 25))).toEqual(none);
  });
});
