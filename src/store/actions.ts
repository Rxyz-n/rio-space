import { align, alignAt, distribute } from "@/layout/arrange";
import { follow } from "@/layout/follow";
import {
  boundsOf,
  freeSpot,
  reachable,
  rectOf,
  sameRect,
} from "@/layout/place";
import type { Part } from "@/model/component";
import { ownParts, takeParts } from "@/model/component";
import {
  DEFAULT_DATA,
  DEFAULT_SIZE,
  KEEP_PX,
  MIN_PX,
  newPicture,
} from "@/model/constants";
import { withPalette } from "@/model/palette";
import { stickerById } from "@/model/stickers";
import { createCard } from "@/model/templates";
import type {
  Align,
  Card,
  CardData,
  CardType,
  Component,
  Doc,
  Frame,
  Palette,
  Rect,
  Site,
  Size,
  Style,
} from "@/model/types";
import { resetRun } from "@/services/focus";
import { isEqual, newId } from "@/utils";
import { insideBorder } from "@/utils/style";
import { commit, getDoc, windowSize, write } from "./index";

export function addCard(
  type: CardType,
  doc: Doc,
  size: Size,
  component?: Component,
): string {
  const card = createCard(
    type,
    freeSpot(DEFAULT_SIZE[type], doc.cards, doc.frame, size),
  );
  if (component) {
    card.component = component.id;
    card.style = component.style;
  }
  commit((d) => ({ ...d, cards: [...d.cards, card] }));
  return card.id;
}

/** Copies the cards a little lower and to the right. Returns the ids of the copies. */
export function duplicate(cards: Card[]): string[] {
  const copies = cards.map((c) => ({
    ...c,
    id: newId(),
    x: c.x + 24,
    y: c.y + 24,
  }));
  commit((d) => ({ ...d, cards: [...d.cards, ...copies] }));
  return copies.map((c) => c.id);
}

export const remove = (ids: string[]) =>
  commit((d) => ({ ...d, cards: d.cards.filter((c) => !ids.includes(c.id)) }));

/** Puts a card at a place, px. If undo took it away while its place was being typed, nothing changes. */
export const setRect = (id: string, patch: Partial<Rect>, key = "") =>
  placeCards([id], ([r]) => [{ ...r, ...patch }], key && `${id}.${key}`);

/** Moves cards together, to where `to` puts the box around them. They all stay reachable: the group stops as a whole rather than lose its shape. */
export const moveCards = (
  ids: string[],
  to: (box: Rect) => Partial<Rect>,
  key = "",
) =>
  commit((d) => {
    const group = d.cards.filter((c) => ids.includes(c.id));
    // Undo took them away while their place was being typed.
    if (!group.length) return d;
    const box = boundsOf(group);
    const { x = box.x, y = box.y } = to(box);
    const dx = Math.max(x - box.x, ...group.map((c) => KEEP_PX - c.w - c.x));
    const dy = Math.max(y - box.y, ...group.map((c) => KEEP_PX - c.h - c.y));
    if (!dx && !dy) return d;
    return {
      ...d,
      cards: d.cards.map((c) =>
        ids.includes(c.id) ? { ...c, x: c.x + dx, y: c.y + dy } : c,
      ),
    };
  }, key && `${ids.join()}.${key}`);

/** Gives cards new places, worked out from their present ones and the frame. */
const placeCards = (
  ids: string[],
  place: (cards: Rect[], frame: Frame) => Rect[],
  key = "",
) =>
  commit((d) => {
    const group = d.cards.filter((c) => ids.includes(c.id));
    const places = place(group.map(rectOf), d.frame);
    const moved = new Map(group.map((c, i) => [c, reachable(places[i])]));
    // Already in place: nothing to undo.
    if (group.every((c) => sameRect(c, moved.get(c)!))) return d;
    return {
      ...d,
      cards: d.cards.map((c) => {
        const to = moved.get(c);
        return to ? { ...c, ...to } : c;
      }),
    };
  }, key);

/** Where cards go along an axis: inside the frame's border and padding, in the window as it is now. */
function frameSpan(frame: Frame, axis: "x" | "y"): [number, number] {
  const { W, H } = insideBorder(windowSize(), frame.borders);
  const [top, right, bottom, left] = frame.padding;
  return axis === "x" ? [left, W - right] : [top, H - bottom];
}

/** Lines cards up at one side, or the middle, of the box around them; cards that would pile up go a gap apart instead, kept inside the frame when they fit. */
export const alignCards = (ids: string[], axis: "x" | "y", to: Align) =>
  placeCards(ids, (cards, frame) =>
    axis === "x"
      ? align(cards, axis, to, frame.gapY, frameSpan(frame, "y"))
      : align(cards, axis, to, frame.gapX, frameSpan(frame, "x")),
  );

/** Moves every card together to one side, or the middle, of the frame, inside its padding. */
export function alignLayout(axis: "x" | "y", to: Align) {
  const { cards, frame } = getDoc();
  const [start, end] = frameSpan(frame, axis);
  moveCards(
    cards.map((c) => c.id),
    (box) => ({
      [axis]: alignAt(axis === "x" ? box.w : box.h, to, start, end),
    }),
  );
}

/** Puts cards in one line, each the frame's gap after the one before. */
export const distributeCards = (ids: string[], axis: "x" | "y") =>
  placeCards(ids, (cards, frame) =>
    distribute(cards, axis, axis === "x" ? frame.gapX : frame.gapY),
  );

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
) =>
  editCard(
    id,
    (c) => ({
      ...c,
      style: { ...c.style, text: { ...c.style.text, ...patch } },
    }),
    key,
  );

/** Turns a card's look into a new component, used by that card. Returns the component's id. Its Auto colors become those they show now, so the component looks the same on every page. */
export function createComponent(card: Card): string {
  const id = newId();
  commit((d) => {
    let n = 1;
    while (d.components.some((c) => c.name === `Component ${n}`)) n++;
    const style = withPalette(card.style, d.palette);
    return {
      ...d,
      components: [...d.components, { id, name: `Component ${n}`, style }],
      cards: d.cards.map((c) =>
        c.id === card.id ? { ...c, component: id, style } : c,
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

/** Gives a card's look to its component, with Auto colors as they show now, like createComponent. The other cards follow, except for what was changed on them. */
export const updateComponent = (card: Card) =>
  commit((d) => {
    const old = d.components.find((c) => c.id === card.component)!;
    const style = withPalette(card.style, d.palette);
    return {
      ...d,
      components: d.components.map((c) => (c === old ? { ...c, style } : c)),
      cards: d.cards.map((c) =>
        c.id === card.id
          ? { ...c, style }
          : c.component === old.id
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
  editCard(id, (c) => ({ ...c, style: takeParts(c.style, style, parts) }));

/** A card no longer following a component: it keeps its look, except the accent color, which only components keep. It follows the page's now. */
const detached = (c: Card): Card => ({
  ...c,
  component: null,
  style: { ...c.style, text: { ...c.style.text, accent: "" } },
});

/** The cards that use it keep their look, see `detached`. */
export const deleteComponent = (id: string) =>
  commit((d) => ({
    ...d,
    components: d.components.filter((c) => c.id !== id),
    cards: d.cards.map((c) => (c.component === id ? detached(c) : c)),
  }));

/** Gives a card a component's look, which it follows from now on. */
export const linkCard = (id: string, { id: component, style }: Component) =>
  editCard(id, (c) => ({ ...c, component, style }));

/** The card stops following its component, see `detached`. */
export const unlinkCard = (id: string) => editCard(id, detached);

export const setData = <T extends CardType>(
  id: string,
  patch: Partial<CardData[T]>,
  key?: string,
) =>
  editCard(id, (c) => ({ ...c, data: { ...c.data, ...patch } }) as Card, key);

/** Changes a widget's data during normal use, as ticking a task: not added to the undo history. */
export const writeData = <T extends CardType>(
  type: T,
  id: string,
  change: (data: CardData[T]) => Partial<CardData[T]>,
) =>
  write((d) => ({
    ...d,
    cards: d.cards.map((c) =>
      c.id === id && c.type === type
        ? ({
            ...c,
            data: { ...c.data, ...change(c.data as CardData[T]) },
          } as Card)
        : c,
    ),
  }));

/** Changes a focus timer's settings, which starts it over, even while it runs. */
export function setFocus(
  id: string,
  patch: Partial<CardData["focus"]>,
  key?: string,
) {
  setData(id, patch, key);
  resetRun(id);
}

/** Changes one site of a shortcut. */
export const setSite = (id: string, site: string, patch: Partial<Site>) =>
  editCard(id, (c) =>
    c.type === "shortcut"
      ? {
          ...c,
          data: {
            ...c.data,
            sites: c.data.sites.map((s) =>
              s.id === site ? { ...s, ...patch } : s,
            ),
          },
        }
      : c,
  );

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
/** The card's box in the shape of a sticker, width divided by height: as large and with the same center, so the selection goes around the sticker. */
function shapeFor(c: Rect, ratio: number): Rect {
  const area = c.w * c.h;
  const w = Math.max(MIN_PX, Math.round(Math.sqrt(area * ratio)));
  const h = Math.max(MIN_PX, Math.round(Math.sqrt(area / ratio)));
  return reachable({
    x: Math.round(c.x + (c.w - w) / 2),
    y: Math.round(c.y + (c.h - h) / 2),
    w,
    h,
  });
}

/** Puts another sticker on a card, one of the app's or an image: it takes the sticker's shape, width divided by height, and the colors are the file's again. */
export const setSticker = (
  id: string,
  choice: Pick<CardData["sticker"], "file" | "image">,
  ratio: number,
) =>
  editCard(id, (c) =>
    c.type === "sticker"
      ? {
          ...c,
          ...shapeFor(c, ratio),
          data: { ...c.data, ...choice, colors: {} },
        }
      : c,
  );

export function setWidget(id: string, type: CardType) {
  editCard(
    id,
    (c) =>
      ({
        ...c,
        type,
        data: DEFAULT_DATA[type],
        ...(type === "sticker" &&
          shapeFor(c, stickerById(DEFAULT_DATA.sticker.file)!.ratio)),
      }) as Card,
  );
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

/** `key`: consecutive changes with the same key merge into one undo step. */
export const setPalette = (patch: Partial<Palette>, key = "") =>
  commit(
    (d) => ({ ...d, palette: { ...d.palette, ...patch } }),
    key && `palette.${key}`,
  );

/** Changes the padding or the gaps; cards placed by them follow. Counts from the start of the run of changes, so going back to the first number puts every card back. */
export const setSpacing = (
  patch: Partial<Pick<Frame, "padding" | "gapX" | "gapY">>,
  key: string,
) =>
  commit((d, base) => {
    const frame = { ...d.frame, ...patch };
    const size = insideBorder(windowSize(), frame.borders);
    const places = follow(base.cards, base.frame, frame, size);
    return {
      ...d,
      frame,
      cards: base.cards.map((c, i) =>
        sameRect(c, places[i]) ? c : { ...c, ...places[i] },
      ),
    };
  }, `frame.${key}`);
