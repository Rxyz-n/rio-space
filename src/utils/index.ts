export const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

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

/** Compares plain data: numbers, texts, arrays and objects of them. */
export const isEqual = (a: unknown, b: unknown): boolean =>
  a === b ||
  (!!a &&
    !!b &&
    typeof a === "object" &&
    typeof b === "object" &&
    Object.keys(a).length === Object.keys(b).length &&
    Object.entries(a).every(([key, v]) => isEqual(v, (b as Obj)[key])));

export const newId = () => Math.random().toString(36).slice(2, 10);

/** Returns an address that is safe to open, or '' if it's invalid (blocks javascript:, data:...). */
export function safeUrl(raw: string): string {
  const text = raw.trim();
  if (!text) return "";
  const hasScheme = /^[a-z][a-z\d+.-]*:(?!\d)/i.test(text);
  try {
    const url = new URL(hasScheme ? text : `https://${text}`);
    return ["http:", "https:", "mailto:"].includes(url.protocol)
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

/** Plain text as HTML, one <div> per line. */
export const textToHtml = (text: string) =>
  text &&
  escapeHtml(text)
    // HTML shows several spaces, or one that starts a line, as if they weren't there.
    .replace(/^ | (?= )/gm, "&nbsp;")
    .split(/\r?\n/)
    .map((line) => `<div>${line || "<br>"}</div>`)
    .join("");

/** Without accents, capitals and spaces: "coccoc" finds "Cốc Cốc". */
const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\p{M}\s]/gu, "")
    .toLowerCase();

/** The keys whose name has this text in it; all of them for "". */
export const findNames = (names: Record<string, string>, text: string) =>
  Object.keys(names).filter((key) => plain(names[key]).includes(plain(text)));

/** Whether a color is closer to black, so it is meant for light cards. */
export function isDark(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b < 128;
}
