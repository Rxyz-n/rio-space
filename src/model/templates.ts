import { newId } from "@/utils";
import {
  BUILT_IN,
  CARD_STYLE,
  DEFAULT_DATA,
  DEFAULT_FRAME,
  DEFAULT_PALETTE,
  NO_LABEL,
  WIDGET_STYLE,
} from "./constants";
import type { Card, CardType, Doc, Rect } from "./types";

export const createCard = (type: CardType, { x, y, w, h }: Rect) =>
  ({
    id: newId(),
    type,
    component: null,
    x,
    y,
    w,
    h,
    style: { ...CARD_STYLE, ...WIDGET_STYLE[type] },
    label: NO_LABEL,
    data: { ...DEFAULT_DATA[type] },
  }) as Card;

export const blankPage = (): Doc => ({
  version: 5,
  frame: DEFAULT_FRAME,
  palette: DEFAULT_PALETTE,
  components: [...BUILT_IN],
  cards: [],
});
