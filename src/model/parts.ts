import type {
  Align,
  Card,
  CardOf,
  ClockPart,
  PartLook,
  Style,
  WidgetPart,
} from "./types";

/** Parts of a widget that can be changed apart from the rest of their card. */
export type PartId = ClockPart;
export type CardWithParts = CardOf<"clock">;

export const PART_NAMES: Record<PartId, string> = {
  time: "Time",
  date: "Date",
};

export const hasParts = (card: Card): card is CardWithParts =>
  card.type === "clock";

/** Dials have no letters, and digital displays have their own. */
export const hasFont = ({ data }: CardWithParts, id: PartId) =>
  id !== "time" || data.face === "text";

/** Whether a part is text, with a line height: all but a dial. */
export const hasLines = ({ data }: CardWithParts, id: PartId) =>
  id !== "time" || data.face !== "analog";

/** How a part looks as long as nothing is changed on it. */
export function cardLook({ style, data }: CardWithParts, id: PartId): PartLook {
  const { accent, ...text } = style.text;
  const look = { ...text, opacity: 100 };
  if (id === "time")
    return {
      ...look,
      color: accent || text.color,
      align: data.face === "analog" ? "center" : text.align,
    };
  // Keeps the attention on the digits of a digital display.
  return data.face === "led" ? { ...look, opacity: 70 } : look;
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

const withPlaces = (
  card: CardWithParts,
  parts: WidgetPart<PartId>[],
  to: Align[],
) =>
  parts.map((p, i) => changeLook(p, { valign: to[i] }, cardLook(card, p.id)));

/** Puts a part at the top, middle or bottom of its card. Others only come along when they would end up on its wrong side. */
export function placePart(card: CardWithParts, index: number, valign: Align) {
  const at = PLACES.indexOf(valign);
  const to = places(card).map((place, i) => {
    const now = PLACES.indexOf(place);
    if (i === index) return valign;
    return PLACES[i < index ? Math.min(now, at) : Math.max(now, at)];
  });
  return withPlaces(card, card.data.parts, to);
}

/** Makes a part look like its card again, also in its place. */
export const resetPart = (card: CardWithParts, index: number) =>
  placePart(card, index, card.style.text.valign).map((p, i) =>
    i === index ? { ...p, own: {} } : p,
  );

/** Makes a part trade places with the one above (-1) or below (1) it. */
export function movePart(card: CardWithParts, index: number, by: 1 | -1) {
  const parts = [...card.data.parts];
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
      trim: [],
    };
  const { parts } = card.data;
  const withFont = parts.filter((p) => hasFont(card, p.id));
  const unique = <T>(values: T[]) => [...new Set(values)];
  return {
    font: unique(withFont.map((p) => p.own.font ?? text.font)),
    weight: unique(withFont.map((p) => p.own.weight ?? text.weight)),
    color: unique(parts.map((p) => p.own.color ?? cardLook(card, p.id).color)),
    size: unique(parts.map((p) => p.own.size ?? text.size)),
    lineHeight: unique(
      parts
        .filter((p) => hasLines(card, p.id))
        .map((p) => p.own.lineHeight ?? text.lineHeight),
    ),
    // Not from cardLook: a dial in the middle isn't the user's doing.
    align: unique(parts.map((p) => p.own.align ?? text.align)),
    valign: unique(places(card)),
    trim: unique(
      parts
        .filter((p) => hasLines(card, p.id))
        .map((p) => p.own.trim ?? text.trim),
    ),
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
  return { ...card, data: { ...card.data, parts } };
}

/** Changes the text of a whole card, its parts included. */
export function changeText(card: Card, patch: Partial<Style["text"]>): Card {
  const text = { ...card.style.text, ...patch };
  // It would keep the time in another color.
  if (patch.color && hasParts(card)) text.accent = "";
  return followText(
    { ...card, style: { ...card.style, text } },
    Object.keys(patch),
  );
}
