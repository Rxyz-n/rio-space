export const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

/** What is left of the spans, each from-to, once `gaps` are taken out of them. */
export const without = (
  spans: [number, number][],
  gaps: [number, number][],
): [number, number][] =>
  gaps.reduce(
    (left, [from, to]) =>
      left
        .flatMap(([a, z]): [number, number][] => [
          [a, Math.min(z, from)],
          [Math.max(a, to), z],
        ])
        .filter(([a, z]) => z > a),
    spans,
  );

/** To 2 decimals, for paths. */
export const round = (n: number) => Math.round(n * 100) / 100;

/** Joins class names, skipping the ones whose condition is false. When two set the same property, the order here doesn't decide which wins. */
export const clsx = (...classes: (string | false | undefined)[]) =>
  classes.filter(Boolean).join(" ");

/** At least two digits: 7 becomes "07". */
export const two = (n: number) => String(n).padStart(2, "0");

/** A moment's time on the computer's clock, as 19:05. */
export function timeText(at: number) {
  const date = new Date(at);
  return `${two(date.getHours())}:${two(date.getMinutes())}`;
}

export type Obj = Record<string, unknown>;
/** Reads untrusted data as an object; {} if it isn't one. */
export const obj = (v: unknown): Obj =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {};

/** Reads untrusted data as a list; [] if it isn't one. */
export const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Compares plain data: numbers, texts, arrays and objects of them. */
export const isEqual = (a: unknown, b: unknown): boolean =>
  a === b ||
  (!!a &&
    !!b &&
    typeof a === "object" &&
    typeof b === "object" &&
    Object.keys(a).length === Object.keys(b).length &&
    Object.entries(a).every(([key, v]) => isEqual(v, (b as Obj)[key])));

/** The same items, with two of them in each other's place. */
export const swap = <T>(items: T[], i: number, j: number) =>
  items.with(i, items[j]).with(j, items[i]);

export const newId = () => Math.random().toString(36).slice(2, 10);

/** Hosts on this computer or its network, as typed: they rarely have https. */
const LOCAL =
  /^(localhost|[\w-]+:\d+|.+\.local(host)?(:\d+)?|\d+(\.\d+){3}(:\d+)?)$/i;

/** Returns an address that is safe to open, or '' if it's invalid (blocks javascript:, data:...). A lone word is only taken with its http:// or port. */
export function safeUrl(raw: string): string {
  const text = raw.trim();
  if (!text) return "";
  const hasScheme = /^[a-z][a-z\d+.-]*:(?!\d)/i.test(text);
  const host = text.split(/[/?#]/)[0];
  const local = LOCAL.test(host);
  if (!hasScheme && !local && !host.includes(".")) return "";
  try {
    const url = new URL(
      hasScheme ? text : `${local ? "http" : "https"}://${text}`,
    );
    return ["http:", "https:", "mailto:"].includes(url.protocol) &&
      // Chrome takes spaces in a host, as %20.
      !url.hostname.includes("%")
      ? url.href
      : "";
  } catch {
    return "";
  }
}

export const isImageUrl = (s: string) => /^(https?:\/\/|data:image\/)/i.test(s);

export const escapeHtml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");

/** Without accents, capitals and spaces: "coccoc" finds "Cốc Cốc". */
export const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\p{M}\s]/gu, "")
    .toLowerCase();

/** Whether a name has this text in it; any has "". */
export const nameHas = (name: string, text: string) =>
  plain(name).includes(plain(text));

/** Name of an SVG file from its path, without the ".svg". */
export const svgFileName = (path: string) =>
  path.slice(path.lastIndexOf("/") + 1, -".svg".length);

/** Address of a picture from its SVG text. */
export const svgUrl = (svg: string) =>
  `data:image/svg+xml,${encodeURIComponent(svg)}`;
