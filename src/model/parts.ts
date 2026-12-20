import { isDark } from "@/utils/style";
import type {
  Align,
  Card,
  CardOf,
  ClockPart,
  PartLook,
  SearchPart,
  Style,
  SystemPart,
  WidgetPart,
} from "./types";

/** Parts of a widget that can be changed apart from the rest of their card. */
export type PartId = ClockPart | SearchPart | SystemPart;
export type CardWithParts =
  CardOf<"clock"> | CardOf<"search"> | CardOf<"system">;
type PartsOf<C extends CardWithParts> = C["data"]["parts"];

export const PART_NAMES: Record<PartId, string> = {
  time: "Time",
  date: "Date",
  icon: "Icon",
  text: "Text",
  cpu: "CPU",
  ram: "RAM",
};

export const hasParts = (card: Card): card is CardWithParts =>
  card.type === "clock" || card.type === "search" || card.type === "system";

/** Whether the parts are in one row, from left to right. */
export const isRow = (card: CardWithParts) =>
  card.type === "search" ||
  (card.type === "system" && card.data.look === "hardware");

/** Whether a part can go up or down by itself. Those in a row do so together, with their card; processor and memory fill it. */
export const hasValign = (card: CardWithParts) => card.type === "clock";

/** Dials and icons have no letters, and digital displays have their own. */
export const hasFont = (card: CardWithParts, id: PartId) =>
  card.type === "clock"
    ? id !== "time" || card.data.face === "text"
    : card.type === "system"
      ? card.data.look !== "led"
      : id !== "icon";

/** Whether a part is text, with a line height: all but dials and icons. */
export const hasLines = (card: CardWithParts, id: PartId) =>
  card.type === "clock"
    ? id !== "time" || card.data.face !== "analog"
    : id !== "icon";

/** Logos keep their own colors. */
export const hasColor = (card: CardWithParts, id: PartId) =>
  id !== "icon" || card.type !== "search" || card.data.icon === "magnifier";

/** Whether a part can go left or right: an icon is as wide as its place in the row. */
export const hasAlign = (id: PartId) => id !== "icon";

/** The parts that take room on the card. A search box without its placeholder can still be typed in. */
export const shownParts = <C extends CardWithParts>(card: C) =>
  card.data.parts.filter((p) => p.visible || p.id === "text") as PartsOf<C>;

/** The blue of ACCENT_OR_BLUE in components/cards/styles.ts, for the color field: mixed with the default text color of dark and of light cards. */
const BLUE = { onDark: "#80b7fd", onLight: "#273e5d" };

/** How a part looks as long as nothing is changed on it. */
export function cardLook(card: CardWithParts, id: PartId): PartLook {
  const { accent, ...text } = card.style.text;
  const look = { ...text, opacity: 100 };
  const main = { ...look, color: accent || text.color };
  if (card.type === "search") return id === "icon" ? main : look;
  if (card.type === "system") {
    // Beside the processor, memory is in the color of the text, except for its graph.
    if (id === "ram" && card.data.look !== "graph") return look;
    const blue = isDark(text.color) ? BLUE.onLight : BLUE.onDark;
    return { ...look, color: accent || blue };
  }
  const { face } = card.data;
  if (id === "time")
    return { ...main, align: face === "analog" ? "center" : text.align };
  // Keeps the attention on the digits of a digital display.
  return face === "led" ? { ...look, opacity: 70 } : look;
}

/** A part with changes to its look. What is set back to the card's follows the card again. */
export const changeLook = <T extends PartId>(
  part: WidgetPart<T>,
  patch: Partial<PartLook>,
  card: PartLook,
): WidgetPart<T> => ({
  ...part,
  own: Object.fromEntries(
    Object.entries({ ...part.own, ...patch }).filter(
      ([key, v]) => !(key in patch) || v !== card[key as keyof PartLook],
    ),
  ),
});

const PLACES: Align[] = ["start", "center", "end"];

/** The valign each part ends up with. Parts always show in their own order: one that would be above the part before it joins that one instead. */
export function places({ style, data }: CardWithParts): Align[] {
  let last = 0;
  return data.parts.map((p) => {
    const own = PLACES.indexOf(p.own.valign ?? style.text.valign);
    last = Math.max(last, own);
    return PLACES[last];
  });
}

const withPlaces = <C extends CardWithParts>(
  card: C,
  parts: WidgetPart<PartId>[],
  to: Align[],
) =>
  parts.map((p, i) =>
    changeLook(p, { valign: to[i] }, cardLook(card, p.id)),
  ) as PartsOf<C>;

/** Puts a part at the top, middle or bottom of its card. Others only come along when they would end up on its wrong side. */
export function placePart<C extends CardWithParts>(
  card: C,
  index: number,
  valign: Align,
) {
  const at = PLACES.indexOf(valign);
  const to = places(card).map((place, i) => {
    const now = PLACES.indexOf(place);
    if (i === index) return valign;
    return PLACES[i < index ? Math.min(now, at) : Math.max(now, at)];
  });
  return withPlaces(card, card.data.parts, to);
}

/** Makes a part look like its card again, also in its place. */
export const resetPart = <C extends CardWithParts>(card: C, index: number) =>
  placePart(card, index, card.style.text.valign).map((p, i) =>
    i === index ? { ...p, own: {} } : p,
  ) as PartsOf<C>;

/** Makes a part trade places with the one before (-1) or after (1) it. */
export function movePart<C extends CardWithParts>(
  card: C,
  index: number,
  by: 1 | -1,
) {
  const parts: WidgetPart<PartId>[] = [...card.data.parts];
  [parts[index], parts[index + by]] = [parts[index + by], parts[index]];
  return withPlaces(card, parts, places(card));
}

/** The different values a card's text has: more than one when its parts don't all look the same, none for what its widget doesn't have. */
export function textValues(card: Card) {
  const { text } = card.style;
  if (!hasParts(card))
    return {
      font: [text.font],
      weight: [text.weight],
      color: [text.color],
      size: [text.size],
      lineHeight: [text.lineHeight],
      align: [text.align],
      valign: [text.valign],
      trim: card.type === "greeting" ? [text.trim] : [],
    };
  const parts: WidgetPart<PartId>[] = card.data.parts;
  // None in the LED look: the card's font is then only for the names beside the digits.
  const withFont = parts.filter((p) => hasFont(card, p.id));
  const withLines = parts.filter((p) => hasLines(card, p.id));
  const unique = <T>(values: T[]) => [...new Set(values)];
  return {
    font: withFont.length
      ? unique(withFont.map((p) => p.own.font ?? text.font))
      : [text.font],
    weight: withFont.length
      ? unique(withFont.map((p) => p.own.weight ?? text.weight))
      : [text.weight],
    color: unique(
      parts
        .filter((p) => hasColor(card, p.id))
        .map((p) => p.own.color ?? cardLook(card, p.id).color),
    ),
    size: unique(parts.map((p) => p.own.size ?? text.size)),
    lineHeight: unique(
      withLines.map((p) => p.own.lineHeight ?? text.lineHeight),
    ),
    // Not from cardLook: a dial in the middle isn't the user's doing.
    align: unique(
      parts.filter((p) => hasAlign(p.id)).map((p) => p.own.align ?? text.align),
    ),
    valign: unique(places(card)),
    trim: unique(withLines.map((p) => p.own.trim ?? text.trim)),
  };
}

/** What a part takes from its card's text. Not its opacity, which comes on top of the card's. */
const SHARED = [
  "font",
  "weight",
  "color",
  "size",
  "lineHeight",
  "align",
  "valign",
  "trim",
];

/** Makes the parts of a card follow it again in what was changed on the card. */
export function followText(card: Card, changed: string[]): Card {
  if (!hasParts(card)) return card;
  const shared = SHARED.filter((key) => changed.includes(key));
  const parts = card.data.parts.map((p) => ({
    ...p,
    own: Object.fromEntries(
      Object.entries(p.own).filter(([key]) => !shared.includes(key)),
    ),
  }));
  return { ...card, data: { ...card.data, parts } } as Card;
}

/** Changes the text of a whole card, its parts included. */
export function changeText(card: Card, patch: Partial<Style["text"]>): Card {
  const text = { ...card.style.text, ...patch };
  // The accent would keep the time in another color. Processor and memory have a blue of their own without one.
  if (patch.color && hasParts(card))
    text.accent = card.type === "system" ? patch.color : "";
  return followText(
    { ...card, style: { ...card.style, text } },
    Object.keys(patch),
  );
}
