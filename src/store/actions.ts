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
import { componentSize, ownParts, takeParts } from "@/model/component";
import {
  DEFAULT_DATA,
  DEFAULT_SIZE,
  KEEP_PX,
  MIN_PX,
  newPicture,
} from "@/model/constants";
import { freeCards, lockOf, lockTo, withLock } from "@/model/lock";
import { withPalette } from "@/model/palette";
import { RIO } from "@/model/rio";
import { stickerById } from "@/model/stickers";
import { createCard, refit } from "@/model/templates";
import type {
  Align,
  Card,
  CardData,
  CardType,
  City,
  Component,
  Doc,
  Frame,
  Label,
  Palette,
  Rect,
  Site,
  Size,
  Song,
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
  const box = component
    ? componentSize(component.id, doc.cards)
    : DEFAULT_SIZE[type];
  const card = createCard(type, freeSpot(box, doc.cards, doc.frame, size));
  if (component) {
    card.component = component.id;
    card.style = component.style;
  }
  commit((d) => ({ ...d, cards: [...d.cards, card] }));
  return card.id;
}

/** Copies the cards a little lower and to the right, with the stickers stuck to them. A stuck sticker copied alone is stuck to the same card. A pet is not copied: a page has one at most. Returns the ids of the copies of `cards`, or of the cards themselves when there are none. */
export function duplicate(cards: Card[]): string[] {
  const chosen = cards.filter((c) => c.type !== "pet").map((c) => c.id);
  if (!chosen.length) return cards.map((c) => c.id);
  // In layer order, so stickers under their card stay under its copy.
  const group = getDoc().cards.filter((c) => {
    const lock = lockOf(c);
    return chosen.includes(c.id) || (lock && chosen.includes(lock.card));
  });
  const ids = new Map(group.map((c) => [c.id, newId()]));
  const copies = group.map((c) => {
    const copy = { ...c, id: ids.get(c.id)!, x: c.x + 24, y: c.y + 24 };
    const lock = lockOf(c);
    if (!lock) return copy;
    const card = ids.get(lock.card);
    return withLock(
      copy,
      card
        ? { ...lock, card }
        : { ...lock, dx: lock.dx + 24, dy: lock.dy + 24 },
    );
  });
  commit((d) => ({ ...d, cards: [...d.cards, ...copies] }));
  return chosen.map((id) => ids.get(id)!);
}

/** Deletes cards, and the stickers stuck to them. */
export const remove = (ids: string[]) =>
  commit((d) => ({
    ...d,
    cards: d.cards.filter((c) => {
      const lock = lockOf(c);
      return !ids.includes(c.id) && !(lock && ids.includes(lock.card));
    }),
  }));

/** Sticks a sticker, where it is, to a card. */
export const lockSticker = (id: string, to: string) =>
  commit((d) => {
    const card = d.cards.find((c) => c.id === to);
    if (!card) return d;
    return {
      ...d,
      cards: d.cards.map((c) =>
        c.id === id ? withLock(c, lockTo(c, card)) : c,
      ),
    };
  });

export const unlockSticker = (id: string) =>
  editCard(id, (c) => withLock(c, null));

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
    freeCards(cards).map((c) => c.id),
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

/** A card no longer following a component: it keeps its look, except the accent color, which only components and a pet's bed keep. It follows the page's now. */
const detached = (c: Card): Card => ({
  ...c,
  component: null,
  style:
    c.type === "pet"
      ? c.style
      : { ...c.style, text: { ...c.style.text, accent: "" } },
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

export const setLabel = (id: string, patch: Partial<Label>) =>
  editCard(id, (c) => ({ ...c, label: { ...c.label, ...patch } }));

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

/** Adds a city to a world clock, after those it has by now: finding it takes a while. */
export const addCity = (id: string, city: City) =>
  editCard(id, (c) =>
    c.type === "world-clock"
      ? { ...c, data: { ...c.data, cities: [...c.data.cities, city] } }
      : c,
  );

/** Adds songs to a card, after those it has by now: storing them takes a while. */
export const addSongs = (id: string, songs: Song[]) =>
  editCard(id, (c) =>
    c.type === "music"
      ? { ...c, data: { ...c.data, songs: [...c.data.songs, ...songs] } }
      : c,
  );

/** The card's box in the shape of a sticker, width divided by height: as large and with the same center, so the selection goes around the sticker. It goes no further past the frame's padding than the card already did. */
function shapeFor(c: Rect, ratio: number): Rect {
  const area = c.w * c.h;
  const w = Math.max(MIN_PX, Math.round(Math.sqrt(area * ratio)));
  const h = Math.max(MIN_PX, Math.round(Math.sqrt(area / ratio)));
  const { frame } = getDoc();
  // Along an axis: centered, then pushed back in, the start before the end.
  const place = (at: number, size: number, next: number, axis: "x" | "y") => {
    const [start, end] = frameSpan(frame, axis);
    const centered = at + (size - next) / 2;
    const most = Math.max(at + size, end) - next;
    return Math.round(Math.max(Math.min(centered, most), Math.min(at, start)));
  };
  return reachable({
    x: place(c.x, c.w, w, "x"),
    y: place(c.y, c.h, h, "y"),
    w,
    h,
  });
}

/** Puts another sticker on a card, one of the app's or an image: it takes the sticker's shape, width divided by height, and the colors are the file's again, unless both are of Rio. */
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
          data: {
            ...c.data,
            ...choice,
            colors:
              RIO.has(c.data.image) && RIO.has(choice.image)
                ? c.data.colors
                : {},
          },
        }
      : c,
  );

/** Puts another widget in a card, with its default content. The card itself stays as it is, but a pet's bed has to stand on its bottom, and only a bed. */
export function setWidget(id: string, type: CardType) {
  editCard(
    id,
    (c) =>
      ({
        ...c,
        type,
        data: DEFAULT_DATA[type],
        // The look of a component is as it was made.
        ...(!c.component &&
          [c.type, type].includes("pet") && {
            style: refit(c.style, c.type, type),
          }),
        ...(type === "sticker" &&
          shapeFor(c, stickerById(DEFAULT_DATA.sticker.file)!.ratio)),
      }) as Card,
  );
  // The card may have had a timer before.
  if (type === "focus") resetRun(id);
}

/** Puts a card above or below all the others. The stickers stuck to it come along: those above it stay just above, those under it just under. */
export const toLayer = (id: string, layer: "front" | "back") =>
  commit((d) => {
    const at = d.cards.findIndex((c) => c.id === id);
    const stickers = d.cards.filter((c) => lockOf(c)?.card === id);
    const under = stickers.filter((c) => d.cards.indexOf(c) < at);
    const above = stickers.filter((c) => d.cards.indexOf(c) > at);
    const moved = [...under, d.cards[at], ...above];
    const rest = d.cards.filter((c) => !moved.includes(c));
    const cards = layer === "front" ? [...rest, ...moved] : [...moved, ...rest];
    return cards.every((c, i) => c === d.cards[i]) ? d : { ...d, cards };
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
    // Stuck stickers go with their cards instead.
    const free = freeCards(base.cards);
    const places = follow(free, base.frame, frame, size);
    return {
      ...d,
      frame,
      cards: base.cards.map((c) => {
        const to = places[free.indexOf(c)];
        return !to || sameRect(c, to) ? c : { ...c, ...to };
      }),
    };
  }, `frame.${key}`);
