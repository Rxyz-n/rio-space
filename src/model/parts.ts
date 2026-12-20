import { isDark } from "@/utils/style";
import { COUNTDOWN_PAIRS, LIGHT } from "./constants";
import type {
  Align,
  Card,
  CardOf,
  ClockPart,
  CountdownPart,
  PartLook,
  SearchPart,
  Style,
  SystemPart,
  WeatherPart,
  WidgetPart,
} from "./types";

/** Parts of a widget that can be changed apart from the rest of their card. */
export type PartId =
  ClockPart | CountdownPart | SearchPart | SystemPart | WeatherPart;
export type CardWithParts =
  | CardOf<"clock">
  | CardOf<"countdown">
  | CardOf<"search">
  | CardOf<"system">
  | CardOf<"weather">;
type PartsOf<C extends CardWithParts> = C["data"]["parts"];

export const PART_NAMES: Record<PartId, string> = {
  time: "Time",
  date: "Date",
  title: "Title",
  icon: "Icon",
  text: "Text",
  label: "Text",
  number: "Number",
  unit: "Unit",
  graph: "Graph",
  temperature: "Temperature",
};

export const hasParts = (card: Card): card is CardWithParts =>
  card.type === "clock" ||
  card.type === "countdown" ||
  card.type === "search" ||
  card.type === "system" ||
  card.type === "weather";

/** Whether the parts are repeated: on every row of a list or of processor and memory, or in the weather now and later. A change to one shows everywhere, and their places are fixed. */
export const isList = (card: Card) =>
  card.type === "system" ||
  card.type === "weather" ||
  (card.type === "countdown" && card.data.look === "list");

/** Whether a part is on the card in the look it has now. */
export const hasPart = (card: CardWithParts, id: PartId) =>
  card.type !== "weather" || card.data.look !== "scene" || id !== "icon";

/** The parts that share a place on the card with this one, itself included: they are moved and aligned together. */
export const placedWith = (card: CardWithParts, id: PartId): PartId[] =>
  (card.type === "countdown" &&
    COUNTDOWN_PAIRS.find((pair: PartId[]) => pair.includes(id))) || [id];

/** Whether the parts are in one row, from left to right. */
export const isRow = (card: CardWithParts) => card.type === "search";

/** Whether a part can go up or down by itself. Those in a row do so together, with their card. */
export const hasValign = (card: CardWithParts) =>
  (card.type === "clock" || card.type === "countdown") && !isList(card);

/** Dials, icons and graphs have no letters, and digital displays have their own. */
export const hasFont = (card: CardWithParts, id: PartId) =>
  card.type === "clock"
    ? id !== "time" || card.data.face === "text"
    : card.type === "system"
      ? id === "label" || (id === "number" && card.data.look !== "led")
      : id !== "icon";

/** Whether a part is text, with a line height: all but dials, icons and graphs. */
export const hasLines = (card: CardWithParts, id: PartId) =>
  card.type === "clock"
    ? id !== "time" || card.data.face !== "analog"
    : id !== "icon" && id !== "graph";

/** Whether a part has a size: graphs take the room that the text leaves. */
export const hasSize = (id: PartId) => id !== "graph";

/** Logos keep their own colors. */
export const hasColor = (card: CardWithParts, id: PartId) =>
  id !== "icon" || card.type !== "search" || card.data.icon === "magnifier";

/** Whether a part can go left or right: an icon is as wide as its place in the row, and the boxes of a timer as their card. */
export const hasAlign = (card: CardWithParts, id: PartId) =>
  id !== "icon" &&
  !isList(card) &&
  (card.type !== "countdown" ||
    card.data.look !== "timer" ||
    id === "title" ||
    id === "date");

/** Whether the parts are at both ends of their card until they are placed: those of a countdown, as long as its gap is Auto. */
const isSpread = (card: Card) =>
  card.type === "countdown" && !isList(card) && card.style.gapY === null;

/** The parts that take room on the card. A search box without its placeholder can still be typed in. */
export const shownParts = <C extends CardWithParts>(card: C) =>
  card.data.parts.filter((p) => p.visible || p.id === "text") as PartsOf<C>;

/** Whether there is anything to keep apart: parts, or the rows they are on. */
export const hasGap = (card: CardWithParts) =>
  card.type === "system" ||
  // Its lines are one block.
  (!(card.type === "weather" && card.data.look === "scene") &&
    new Set(shownParts(card).map((p) => placedWith(card, p.id)[0])).size >
      (isList(card) ? 0 : 1));

/** The blue of ACCENT_OR_BLUE in components/cards/styles.ts, for the color field: mixed with the default text color of dark and of light cards. */
const BLUE = { onDark: "#80b7fd", onLight: "#273e5d" };

/** The colors of the numbers and graphs of processor and memory, as long as none is chosen for them. */
function rowColors({ style, data }: CardOf<"system">): string[] {
  const { accent, color } = style.text;
  const main = accent || (isDark(color) ? BLUE.onLight : BLUE.onDark);
  // Beside the processor, memory is in the color of the text, except for its graph.
  return data.look === "graph" || main === color ? [main] : [main, color];
}

/** The sun and the rain, for the color field: weather icons have a color for each thing until one is chosen. The same as in components/cards/sky-icon.tsx. */
const SKY_COLORS = ["#ffb429", "#3b93e6"];

/** The colors of the text and of the temperature now. A scene is dark, also on a card made for dark text. */
export function weatherColors({ style, data }: CardOf<"weather">) {
  const { accent, color } = style.text;
  const readable = (c: string) =>
    data.look === "scene" && isDark(c) ? LIGHT : c;
  return { color: readable(color), main: readable(accent || color) };
}

/** How a part looks as long as nothing is changed on it. Its color is "" when it has several: see partColors. */
export function cardLook(card: CardWithParts, id: PartId): PartLook {
  const { accent, ...text } = card.style.text;
  const look = { ...text, opacity: 100 };
  const main = { ...look, color: accent || text.color };
  if (card.type === "search") return id === "icon" ? main : look;
  if (card.type === "system") {
    if (id === "label")
      return { ...look, opacity: card.data.look === "graph" ? 100 : 70 };
    const [color, other] = rowColors(card);
    return { ...look, color: other ? "" : color };
  }
  if (card.type === "weather") {
    if (id === "icon") return { ...look, color: accent };
    const { color, main } = weatherColors(card);
    // Only the temperature now has the accent color.
    const varied = id === "temperature" && main !== color;
    return { ...look, color: varied ? "" : color };
  }
  if (card.type === "countdown") {
    const first = placedWith(card, id).includes(card.data.parts[0].id);
    const valign = isSpread(card) ? (first ? "start" : "end") : text.valign;
    if (id === "number") return { ...main, valign };
    if (id !== "title") return { ...look, opacity: 70, valign };
    const weight = isList(card) ? text.weight : Math.max(600, text.weight);
    return { ...look, weight, valign };
  }
  const { face } = card.data;
  if (id === "time")
    return { ...main, align: face === "analog" ? "center" : text.align };
  // Keeps the attention on the digits of a digital display.
  return face === "led" ? { ...look, opacity: 70 } : look;
}

/** The colors a part shows; none when it can't be changed. */
export function partColors(card: CardWithParts, part: WidgetPart<PartId>) {
  if (!hasColor(card, part.id)) return [];
  if (part.own.color) return [part.own.color];
  if (card.type === "weather") {
    const { accent } = card.style.text;
    if (part.id === "icon") return accent ? [accent] : SKY_COLORS;
    const { color, main } = weatherColors(card);
    return part.id === "label" || main === color ? [color] : [main, color];
  }
  return card.type === "system" && part.id !== "label"
    ? rowColors(card)
    : [cardLook(card, part.id).color];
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
export function places(card: CardWithParts): Align[] {
  let last = 0;
  return card.data.parts.map((p) => {
    const own = PLACES.indexOf(p.own.valign ?? cardLook(card, p.id).valign);
    last = Math.max(last, own);
    return PLACES[last];
  });
}

const withPlaces = <C extends CardWithParts>(
  card: C,
  parts: WidgetPart<PartId>[],
  to: Align[],
) => {
  // The place a part has by itself can depend on the order.
  const next = { ...card, data: { ...card.data, parts } } as C;
  return parts.map((p, i) =>
    changeLook(p, { valign: to[i] }, cardLook(next, p.id)),
  ) as PartsOf<C>;
};

/** Puts a part at the top, middle or bottom of its card. Others only come along when they would end up on its wrong side. */
export function placePart<C extends CardWithParts>(
  card: C,
  index: number,
  valign: Align,
) {
  const { parts } = card.data;
  const together = placedWith(card, parts[index].id);
  const at = PLACES.indexOf(valign);
  const to = places(card).map((place, i) => {
    const now = PLACES.indexOf(place);
    if (together.includes(parts[i].id)) return valign;
    return PLACES[i < index ? Math.min(now, at) : Math.max(now, at)];
  });
  return withPlaces(card, parts, to);
}

/** Puts a part at the left, middle or right of its card. */
export function alignPart<C extends CardWithParts>(
  card: C,
  index: number,
  align: Align,
) {
  const parts: WidgetPart<PartId>[] = card.data.parts;
  const together = placedWith(card, parts[index].id);
  return parts.map((p) =>
    together.includes(p.id)
      ? changeLook(p, { align }, cardLook(card, p.id))
      : p,
  ) as PartsOf<C>;
}

/** Makes a part look like its card again, also in its place. */
export function resetPart<C extends CardWithParts>(card: C, index: number) {
  const { align, valign } = cardLook(card, card.data.parts[index].id);
  const parts = alignPart(card, index, align);
  const aligned = { ...card, data: { ...card.data, parts } } as C;
  return placePart(aligned, index, valign).map((p, i) =>
    i === index ? { ...p, own: {} } : p,
  ) as PartsOf<C>;
}

/** Makes a part, with those it shares its place with, trade places with what is before (-1) or after (1). */
export function movePart<C extends CardWithParts>(
  card: C,
  index: number,
  by: 1 | -1,
) {
  const parts: WidgetPart<PartId>[] = [...card.data.parts];
  // As many on both sides: a countdown only has pairs, other widgets none.
  const { length } = placedWith(card, parts[index].id);
  const from = index - (index % length) - (by < 0 ? length : 0);
  parts.splice(from + length, 0, ...parts.splice(from, length));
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
  const withFont = parts.filter((p) => hasFont(card, p.id));
  const withLines = parts.filter((p) => hasLines(card, p.id));
  const withAlign = parts.filter((p) => hasAlign(card, p.id));
  const unique = <T>(values: T[]) => [...new Set(values)];
  return {
    font: unique(withFont.map((p) => p.own.font ?? text.font)),
    weight: unique(withFont.map((p) => p.own.weight ?? text.weight)),
    color: unique(
      parts
        .map((p) => partColors(card, p))
        // Colors that are not from the text.
        .filter((colors) => colors !== SKY_COLORS)
        .flat(),
    ),
    size: unique(
      parts.filter((p) => hasSize(p.id)).map((p) => p.own.size ?? text.size),
    ),
    lineHeight: unique(
      withLines.map((p) => p.own.lineHeight ?? text.lineHeight),
    ),
    // Not from cardLook: a dial in the middle isn't the user's doing.
    align: withAlign.length
      ? unique(withAlign.map((p) => p.own.align ?? text.align))
      : [text.align],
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
  // The accent would keep the time in another color. The numbers of processor and memory have a blue of their own without one.
  if (patch.color && hasParts(card))
    text.accent = card.type === "system" ? patch.color : "";
  const next = followText(
    { ...card, style: { ...card.style, text } },
    Object.keys(patch),
  );
  // Parts at both ends of their card don't follow its text there: each has to be told.
  if (!patch.valign || !isSpread(next) || !hasParts(next)) return next;
  const parts = next.data.parts.map((p) => ({
    ...p,
    own: { ...p.own, valign: patch.valign },
  }));
  return { ...next, data: { ...next.data, parts } } as Card;
}
