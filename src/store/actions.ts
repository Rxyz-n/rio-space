import { follow } from "@/layout/follow";
import { freeSpot, reachable, rectOf, sameRect } from "@/layout/place";
import type { Part } from "@/model/component";
import { ownParts, TEXT_PARTS, takeParts } from "@/model/component";
import { DEFAULT_DATA, DEFAULT_SIZE, newPicture } from "@/model/constants";
import type { CardWithParts, PartId } from "@/model/parts";
import { changeText, followText } from "@/model/parts";
import { createCard } from "@/model/templates";
import type {
  Card,
  CardData,
  CardType,
  Component,
  Doc,
  Frame,
  Rect,
  Style,
  WidgetPart,
} from "@/model/types";
import { resetRun } from "@/services/focus";
import { isEqual, newId } from "@/utils";
import { commit, windowSize } from "./index";

export function addCard(
  type: CardType,
  doc: Doc,
  W: number,
  component?: Component,
): string {
  const card = createCard(
    type,
    freeSpot(DEFAULT_SIZE[type], doc.cards, doc.frame, W),
  );
  if (component) {
    card.component = component.id;
    card.style = component.style;
  }
  commit((d) => ({ ...d, cards: [...d.cards, card] }));
  return card.id;
}

export function duplicate(card: Card): string {
  const id = newId();
  const copy = { ...card, id, x: card.x + 24, y: card.y + 24 };
  commit((d) => ({ ...d, cards: [...d.cards, copy] }));
  return id;
}

export const remove = (id: string) =>
  commit((d) => ({ ...d, cards: d.cards.filter((c) => c.id !== id) }));

/** Puts a card at a place, px. */
export const setRect = (id: string, patch: Partial<Rect>, key = "") =>
  commit((d) => {
    const card = d.cards.find((c) => c.id === id)!;
    const to = reachable({ ...rectOf(card), ...patch });
    if (sameRect(to, card)) return d;
    return {
      ...d,
      cards: d.cards.map((c) => (c === card ? { ...c, ...to } : c)),
    };
  }, key && `${id}.${key}`);

/** Moves a card with the keyboard. */
export const nudge = ({ id, x, y }: Card, dx: number, dy: number) =>
  setRect(id, { x: x + dx, y: y + dy }, "nudge");

const editCard = (id: string, edit: (c: Card) => Card, key = "") =>
  commit((d) => {
    const cards = d.cards.map((c) => (c.id === id ? edit(c) : c));
    // Choosing what it already has is nothing to undo.
    return isEqual(cards, d.cards) ? d : { ...d, cards };
  }, key && `${id}.${key}`);

export const setStyle = (id: string, patch: Partial<Style>, key?: string) =>
  editCard(id, (c) => ({ ...c, style: { ...c.style, ...patch } }), key);

export const setText = (
  id: string,
  patch: Partial<Style["text"]>,
  key?: string,
) => editCard(id, (c) => changeText(c, patch), key);

/** Turns a card's look into a new component, used by that card. Returns the component's id. */
export function createComponent(card: Card): string {
  const id = newId();
  commit((d) => {
    let n = 1;
    while (d.components.some((c) => c.name === `Component ${n}`)) n++;
    return {
      ...d,
      components: [
        ...d.components,
        { id, name: `Component ${n}`, style: card.style },
      ],
      cards: d.cards.map((c) =>
        c.id === card.id ? { ...c, component: id } : c,
      ),
    };
  });
  return id;
}

export const renameComponent = (id: string, name: string) =>
  commit((d) => ({
    ...d,
    components: d.components.map((c) => (c.id === id ? { ...c, name } : c)),
  }));

/** Gives a card's look to its component. The other cards follow, except for what was changed on them. */
export const updateComponent = ({ component: id, style }: Card) =>
  commit((d) => {
    const old = d.components.find((c) => c.id === id)!;
    return {
      ...d,
      components: d.components.map((c) => (c === old ? { ...c, style } : c)),
      cards: d.cards.map((c) =>
        c.component === id
          ? {
              ...c,
              style: takeParts(style, c.style, ownParts(c.style, old.style)),
            }
          : c,
      ),
    };
  });

/** Makes some parts of a card follow its component again. */
export const resetCard = (id: string, { style }: Component, parts: Part[]) =>
  editCard(id, (c) =>
    followText({ ...c, style: takeParts(c.style, style, parts) }, parts),
  );

/** The cards that use it keep their look. */
export const deleteComponent = (id: string) =>
  commit((d) => ({
    ...d,
    components: d.components.filter((c) => c.id !== id),
    cards: d.cards.map((c) =>
      c.component === id ? { ...c, component: null } : c,
    ),
  }));

/** Gives a card a component's look, which it follows from now on, its parts included. */
export const linkCard = (id: string, { id: component, style }: Component) =>
  editCard(id, (c) => followText({ ...c, component, style }, TEXT_PARTS));

/** The card keeps its look but stops following its component. */
export const unlinkCard = (id: string) =>
  editCard(id, (c) => ({ ...c, component: null }));

export const setData = <T extends CardType>(
  id: string,
  patch: Partial<CardData[T]>,
  key?: string,
) =>
  editCard(id, (c) => ({ ...c, data: { ...c.data, ...patch } }) as Card, key);

/** `parts`: all those of the card's widget. */
export const setParts = (
  id: string,
  parts: WidgetPart<PartId>[],
  key?: string,
) => editCard(id, (c) => ({ ...c, data: { ...c.data, parts } }) as Card, key);

export const hidePart = ({ id, data }: CardWithParts, part: PartId) =>
  setParts(
    id,
    data.parts.map((p) => (p.id === part ? { ...p, visible: false } : p)),
  );

/** Changes a focus timer's settings, which starts it over, even while it runs. */
export function setFocus(
  id: string,
  patch: Partial<CardData["focus"]>,
  key?: string,
) {
  setData(id, patch, key);
  resetRun(id);
}

/** Adds pictures to a card, after those it has by now: storing them takes a while. */
export const addPictures = (id: string, images: string[]) =>
  editCard(id, (c) =>
    c.type === "pictures"
      ? {
          ...c,
          data: {
            ...c.data,
            images: [...c.data.images, ...images.map(newPicture)],
          },
        }
      : c,
  );

/** Puts another widget in a card, with its default content; the card itself stays as it is. */
export function setWidget(id: string, type: CardType) {
  editCard(id, (c) => ({ ...c, type, data: DEFAULT_DATA[type] }) as Card);
  // The card may have had a timer before.
  if (type === "focus") resetRun(id);
}

/** Puts a card above or below all the others. */
export const toLayer = (id: string, layer: "front" | "back") =>
  commit((d) => {
    const card = d.cards.find((c) => c.id === id)!;
    const rest = d.cards.filter((c) => c.id !== id);
    if (card === (layer === "front" ? d.cards.at(-1) : d.cards[0])) return d;
    return {
      ...d,
      cards: layer === "front" ? [...rest, card] : [card, ...rest],
    };
  });

/** `key`: consecutive changes with the same key merge into one undo step. */
export const setFrame = (patch: Partial<Frame>, key = "") =>
  commit(
    (d) => ({ ...d, frame: { ...d.frame, ...patch } }),
    key && `frame.${key}`,
  );

/** Changes the padding or the gaps; cards placed by them follow. Counts from the start of the run of changes, so going back to the first number puts every card back. */
export const setSpacing = (
  patch: Partial<Pick<Frame, "padding" | "gapX" | "gapY">>,
  key: string,
) =>
  commit((d, base) => {
    const frame = { ...d.frame, ...patch };
    const places = follow(base.cards, base.frame, frame, windowSize());
    return {
      ...d,
      frame,
      cards: base.cards.map((c, i) =>
        sameRect(c, places[i]) ? c : { ...c, ...places[i] },
      ),
    };
  }, `frame.${key}`);
