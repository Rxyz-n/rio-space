import { isEqual, newId } from "@/utils";
import {
  BUILT_IN,
  CARD_STYLE,
  DEFAULT_DATA,
  DEFAULT_FRAME,
  DEFAULT_PALETTE,
  NO_LABEL,
  WIDGET_STYLE,
} from "./constants";
import type { Card, CardType, Doc, Rect, Style } from "./types";

const styleOf = (type: CardType): Style => ({
  ...CARD_STYLE,
  ...WIDGET_STYLE[type],
});

export const createCard = (type: CardType, { x, y, w, h }: Rect) =>
  ({
    id: newId(),
    type,
    component: null,
    group: null,
    x,
    y,
    w,
    h,
    style: styleOf(type),
    label: NO_LABEL,
    data: { ...DEFAULT_DATA[type] },
  }) as Card;

/** A card's style once it holds another widget: its padding and alignment become the new one's, but for what the user has set. */
export function refit(style: Style, from: CardType, to: CardType): Style {
  const [old, next] = [styleOf(from), styleOf(to)];
  const take = <T>(now: T, was: T, then: T) => (isEqual(now, was) ? then : now);
  const { text } = style;
  return {
    ...style,
    padding: take(style.padding, old.padding, next.padding),
    text: {
      ...text,
      align: take(text.align, old.text.align, next.text.align),
      valign: take(text.valign, old.text.valign, next.text.valign),
    },
  };
}

export const blankPage = (): Doc => ({
  version: 5,
  frame: DEFAULT_FRAME,
  palette: DEFAULT_PALETTE,
  components: [...BUILT_IN],
  cards: [],
});
