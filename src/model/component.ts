import { isEqual } from "@/utils";
import { BUILT_IN_SIZE, DEFAULT_SIZE, DEFAULT_STYLE } from "./constants";
import type { Card, Style } from "./types";

type Text = Style["text"];
type Box = Omit<Style, "text">;
/** One thing a card can have on its own while it follows a component: a property of its look, or of its text. */
export type Part = keyof Box | keyof Text;

const flat = ({ text, ...box }: Style): Box & Text => ({ ...box, ...text });

export const TEXT_PARTS = Object.keys(DEFAULT_STYLE.text) as (keyof Text)[];
export const PARTS = Object.keys(flat(DEFAULT_STYLE)) as Part[];

/** The parts of a card's look that differ from its component's. */
export function ownParts(style: Style, component: Style): Part[] {
  const a = flat(style);
  const b = flat(component);
  return PARTS.filter((p) => !isEqual(a[p], b[p]));
}

/** A look with some parts taken from another one. */
export function takeParts(style: Style, from: Style, parts: Part[]): Style {
  const { text, ...box } = from;
  const pick = <T extends object>(source: T) =>
    Object.fromEntries(
      Object.entries(source).filter(([key]) => parts.includes(key as Part)),
    ) as Partial<T>;
  return { ...style, ...pick(box), text: { ...style.text, ...pick(text) } };
}

/** Size of a new card with this component: a built-in one has its own, any other takes that of the first card that follows it. */
export function componentSize(id: string, cards: Card[]) {
  const { w, h } =
    BUILT_IN_SIZE[id] ??
    cards.find((c) => c.component === id) ??
    DEFAULT_SIZE.empty;
  return { w, h };
}
