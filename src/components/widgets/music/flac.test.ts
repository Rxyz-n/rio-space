import { describe, expect, it } from "vitest";

import { readFlac } from "./flac";

const utf8 = (text: string) => [...new TextEncoder().encode(text)];
const big = (n: number) => [n >> 24, n >> 16, n >> 8, n].map((b) => b & 255);
const text = (s: string, size = big) => [...size(utf8(s).length), ...utf8(s)];
const little = (n: number) => big(n).reverse();

const block = (type: number, body: number[]) => [
  type,
  ...big(body.length).slice(1),
  ...body,
];
const comments = (...list: string[]) =>
  block(4, [
    ...text("maker", little),
    ...little(list.length),
    ...list.flatMap((s) => text(s, little)),
  ]);
const picture = (type: string, bytes: number[]) =>
  block(6, [
    ...big(3),
    ...text(type),
    ...text("Bìa"),
    ...Array(16).fill(1),
    ...big(bytes.length),
    ...bytes,
  ]);
/** A file with these blocks, then some sound. */
const file = (...blocks: number[][]) => {
  const all = [block(0, Array(34).fill(0)), ...blocks];
  all[all.length - 1][0] += 128;
  return new Uint8Array([...utf8("fLaC"), ...all.flat(), 0xff, 0xf8, 0x69]);
};

const PNG = [0x89, 0x50, 0x4e, 0x47, 0, 0xff, 7];

describe("readFlac", () => {
  it("reads the name, the first artist and the first picture", () => {
    const tags = readFlac(
      file(
        comments("ALBUM=x", "title=Đà Lạt = mưa ", "ARTIST=Mochi", "ARTIST=B"),
        block(1, Array(300).fill(0)),
        picture("image/png", PNG),
        picture("image/jpeg", [1]),
      ),
    )!;
    expect(tags.title).toBe("Đà Lạt = mưa");
    expect(tags.artist).toBe("Mochi");
    expect(tags.picture!.type).toBe("image/png");
    expect([...tags.picture!.bytes]).toEqual(PNG);
  });

  it("leaves out what the file doesn't tell", () => {
    const none = { title: "", artist: "", picture: null };
    expect(readFlac(file())).toEqual(none);
    expect(readFlac(file(comments(), picture("-->", PNG)))).toEqual(none);
  });

  it("stops at the end of a file that is cut off", () => {
    const whole = file(comments("TITLE=Rain", "ARTIST=Mochi"));
    for (let n = 4; n < whole.length; n++)
      expect(readFlac(whole.slice(0, n))).not.toBeNull();
  });

  it("isn't for other files", () => {
    expect(readFlac(new Uint8Array([0x49, 0x44, 0x33, 3, 0]))).toBeNull();
    expect(readFlac(new Uint8Array())).toBeNull();
  });
});
