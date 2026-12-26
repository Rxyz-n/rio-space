import { align, alignAt, distribute } from "@/layout/arrange";
import { follow } from "@/layout/follow";
import {
  boundsOf,
  contains,
  freeSpot,
  rectOf,
  sameRect,
  scrollSize,
} from "@/layout/place";
import type { Part } from "@/model/component";
import { componentSize, ownParts, takeParts } from "@/model/component";
import {
  DEFAULT_DATA,
  DEFAULT_SIZE,
  MIN_PX,
  newPicture,
} from "@/model/constants";
import type { Place } from "@/model/group";
import {
  canGroup,
  groupRoom,
  insideGroup,
  onPage,
  pageCards,
  placeOf,
  takeOut,
} from "@/model/group";
import {
  changePlace,
  freeCards,
  lockOf,
  lockTo,
  renewIds,
  settle,
  stuckTo,
  withLock,
} from "@/model/lock";
import { freeName } from "@/model/pages";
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
  Four,
  Frame,
  Label,
  Palette,
  Point,
  Rect,
  Site,
  Size,
  Song,
  Style,
} from "@/model/types";
import { resetRun } from "@/services/focus";
import { clamp, newId } from "@/utils";
import { insideBorder } from "@/utils/style";
import { commit, getDoc, windowSize, write } from "./index";

/** `into`: id of a Group to add it to, if it can be in one. It is made to fit there. A full Group grows down to hold it. */
export function addCard(
  type: CardType,
  doc: Doc,
  size: Size,
  component?: Component,
  into: string | null = null,
): string {
  const place = placeOf(doc, canGroup({ type }) ? into : null, size);
  const { group } = place;
  let { w, h } = component
    ? componentSize(component.id, doc.cards)
    : DEFAULT_SIZE[type];
  const [top, right, bottom, left] = place.padding;
  if (group) {
    w = Math.max(MIN_PX, Math.min(w, place.W - left - right));
    h = Math.max(MIN_PX, Math.min(h, place.H - top - bottom));
  }
  const spot = freeSpot(
    { w, h },
    doc.cards.filter((c) => c.group === group),
    { ...place, overflow: group ? "auto" : doc.frame.overflow },
    place,
  );
  const card = { ...createCard(type, spot), group };
  if (component) {
    card.component = component.id;
    card.style = component.style;
  }
  const missing = Math.max(0, spot.y + h - (place.H - bottom));
  commit((d) => ({
    ...d,
    cards: [
      ...d.cards.map((c) =>
        c.id === group && missing ? { ...c, h: c.h + missing } : c,
      ),
      card,
    ],
  }));
  return card.id;
}

/** The cards among these, those in them, and the stickers stuck to any of them. */
function goingWith(cards: Card[], ids: string[]): Card[] {
  const own = cards
    .filter((c) => [c.id, c.group].some((id) => id && ids.includes(id)))
    .map((c) => c.id);
  return cards.filter((c) =>
    [c.id, lockOf(c)?.card].some((id) => id && own.includes(id)),
  );
}

/** How far a copy is from the card under it, px. */
const COPY_STEP = 24;

/** Moves copies together. Those in a Group or stuck to a card that is copied too go along by themselves. */
function shiftCopies(copies: Card[], dx: number, dy: number): Card[] {
  const ids = new Set(copies.map((c) => c.id));
  return copies.map((c) => {
    const lock = lockOf(c);
    if ([c.group, lock?.card].some((id) => id && ids.has(id))) return c;
    const moved = { ...c, x: c.x + dx, y: c.y + dy };
    return lock
      ? withLock(moved, { ...lock, dx: lock.dx + dx, dy: lock.dy + dy })
      : moved;
  });
}

/** Copies the cards a little lower and to the right, with the stickers stuck to them and the cards in them. A stuck sticker copied alone is stuck to the same card. A pet is not copied: a page has one at most. Returns the ids of the copies of `cards`, or of the cards themselves when there are none. */
export function duplicate(cards: Card[]): string[] {
  const chosen = cards.filter((c) => c.type !== "pet").map((c) => c.id);
  if (!chosen.length) return cards.map((c) => c.id);
  // In layer order, so stickers under their card stay under its copy.
  const { ids, copies } = renewIds(goingWith(getDoc().cards, chosen));
  const added = shiftCopies(copies, COPY_STEP, COPY_STEP);
  commit((d) => ({ ...d, cards: [...d.cards, ...added] }));
  return chosen.map((id) => ids.get(id)!);
}

/** What was copied last, in this tab, for any of its pages. `chosen`: the ids of the cards selected then, placed on the page; `cards` also has what goes with them. `components`: those of the page they were on. Not kept for later tabs: the images of cards that were cut could be cleaned up by then. */
let copied: { chosen: string[]; cards: Card[]; components: Component[] } = {
  chosen: [],
  cards: [],
  components: [],
};

/** Keeps the cards as they are now for `paste`, with the stickers stuck to them and the cards in them. */
export function copy(chosen: string[]) {
  const { cards, components } = getDoc();
  // Where they are on screen: they may be pasted out of their Group.
  const out = cards.filter((c) => c.group && chosen.includes(c.id));
  copied = {
    chosen,
    cards: goingWith(takeOut(cards, out), chosen),
    components,
  };
}

/** How far a box has to move to be inside the padding of a Group; its top left corner when it is too large. */
function wayInto(box: Rect, { x, y, W, H, padding }: Place): Point {
  const [top, right, bottom, left] = padding;
  const move = (at: number, size: number, start: number, end: number) =>
    Math.max(Math.min(at, end - size), start) - at;
  return [
    move(box.x, box.w, x + left, x + W - right),
    move(box.y, box.h, y + top, y + H - bottom),
  ];
}

/** Adds the copied cards where they were, or a little lower and to the right of a card that is still there. `group`: id of the Group they go into, but for what can't be in one. The components they follow come along; one the page already has gives them its look. A pet is left out when the page has one. Returns the ids of the cards that were selected when copying, none when nothing is added. */
export function paste(group: string | null): string[] {
  const doc = getDoc();
  const hasPet = doc.cards.some((c) => c.type === "pet");
  const chosen = copied.cards
    .filter((c) => copied.chosen.includes(c.id))
    .filter((c) => !(hasPet && c.type === "pet"))
    .map((c) => c.id);
  if (!chosen.length) return [];
  const { ids, copies } = renewIds(goingWith(copied.cards, chosen));
  const pasted = chosen.map((id) => ids.get(id)!);

  const components = copied.components
    .filter((c) => copies.some((o) => o.component === c.id))
    .filter((c) => !doc.components.some((o) => o.id === c.id))
    .map((c) => ({ ...c, name: freeName(c.name, doc.components) }));
  const styled = copies.map((c) => {
    const [was, now] = [copied, doc].map((d) =>
      d.components.find((o) => o.id === c.component),
    );
    if (!was || !now) return c;
    const own = ownParts(c.style, was.style);
    return { ...c, style: takeParts(now.style, c.style, own) };
  });

  // A sticker copied alone goes to where its card is now, or comes unstuck on another page.
  const placed = settle([...doc.cards, ...styled]).slice(doc.cards.length);
  const entering = placed.filter(
    (c) => group && pasted.includes(c.id) && canGroup(c),
  );
  let [dx, dy] = entering.length
    ? wayInto(boundsOf(entering), placeIn(doc, group))
    : [0, 0];
  const first = placed.find((c) => c.id === pasted[0])!;
  const isTaken = () =>
    doc.cards.some((c) =>
      sameRect(
        onPage(
          c,
          doc.cards.find((o) => o.id === c.group),
        ),
        { ...first, x: first.x + dx, y: first.y + dy },
      ),
    );
  while (isTaken()) {
    dx += COPY_STEP;
    dy += COPY_STEP;
  }
  commit((d) => ({
    ...d,
    components: [...d.components, ...components],
    cards: changePlace(
      [...d.cards, ...shiftCopies(placed, dx, dy)],
      entering.map((c) => c.id),
      group,
    ),
  }));
  return pasted;
}

/** Deletes cards, the stickers stuck to them and the cards in them. */
export const remove = (ids: string[]) =>
  commit((d) => {
    const gone = goingWith(d.cards, ids);
    return { ...d, cards: d.cards.filter((c) => !gone.includes(c)) };
  });

/** Room left around cards when a Group is put around them, px. Less at the edges of the page, for the Group to stay on it. */
const GROUP_MARGIN = 16;

/** Puts cards into a Group, where they are on screen: into the one among them, which grows to hold them, else into a new one around them. They keep their look. A new Group has the room around them as its padding, so they keep to it. Stickers and pets stay out; a sticker stuck to one of the cards stays stuck to it. Returns the Group's id, "" when there is no card to put in. */
export function groupCards(ids: string[]): string {
  const doc = getDoc();
  const { cards } = doc;
  const chosen = pageCards(cards).filter((c) => ids.includes(c.id));
  const added = chosen.filter(canGroup);
  if (!added.length) return "";
  const old = chosen.find((c) => c.type === "group");
  const was = old && insideGroup(old);
  const base = old ?? createCard("group", boundsOf(added));
  const [top, right, bottom, left] = groupRoom(base);
  const page = scrollSize(pageCards(cards), doc.frame, placeIn(doc, null));
  const margins = ({ x, y, w, h }: Rect) =>
    [y - top, page.W - x - w - right, page.H - y - h - bottom, x - left].map(
      (room) => clamp(room, 0, GROUP_MARGIN),
    ) as Four;
  const box = boundsOf([
    ...(was ? [was] : []),
    ...added
      .filter((c) => !was || !contains(was, c))
      .map((c) => {
        const [t, r, b, l] = margins(c);
        return { x: c.x - l, y: c.y - t, w: c.w + l + r, h: c.h + t + b };
      }),
  ]);
  const group: Card = {
    ...base,
    x: box.x - left,
    y: box.y - top,
    w: box.w + left + right,
    h: box.h + top + bottom,
    ...(!old && {
      style: { ...base.style, padding: margins(boundsOf(added)) },
    }),
  };
  const { under, above } = stuckTo(
    cards,
    added.map((c) => c.id),
  );
  const stuck = [...under, ...above];
  const inside = (c: Card, from: Pick<Rect, "x" | "y">): Card => ({
    ...c,
    group: group.id,
    x: c.x + from.x - box.x,
    y: c.y + from.y - box.y,
  });
  // A new Group takes the place of the topmost card.
  const place = old ?? added.at(-1);
  commit((d) => ({
    ...d,
    cards: cards.flatMap((c) => {
      if (stuck.includes(c)) return [];
      const kept = added.includes(c)
        ? [inside(c, { x: 0, y: 0 })]
        : c === old
          ? []
          : [was && c.group === group.id ? inside(c, was) : c];
      return c === place ? [...kept, ...under, group, ...above] : kept;
    }),
  }));
  return group.id;
}

/** Makes a Group just large enough for the cards in it and its padding. They stay where they are on screen, unless the Group would go past the left or top edge of the page: there it stops, and they move in. */
export const fitGroup = (id: string) =>
  commit(
    (d) => {
      const group = d.cards.find((c) => c.id === id);
      const inside = d.cards.filter((c) => c.group === id);
      if (!group || !inside.length) return d;
      const box = boundsOf(inside);
      const [top, right, bottom, left] = groupRoom(group).map(
        (n, i) => n + group.style.padding[i],
      );
      const corner = insideGroup(group);
      const to = {
        x: Math.max(corner.x + box.x - left, Math.min(group.x, 0)),
        y: Math.max(corner.y + box.y - top, Math.min(group.y, 0)),
        w: left + box.w + right,
        h: top + box.h + bottom,
      };
      const dx = group.style.padding[3] - box.x;
      const dy = group.style.padding[0] - box.y;
      return {
        ...d,
        cards: d.cards.map((c) =>
          c.id === id
            ? { ...c, ...to }
            : c.group === id
              ? { ...c, x: c.x + dx, y: c.y + dy }
              : c,
        ),
      };
    },
    "",
    false,
  );

/** Takes cards out of their Group, and every card out of the Groups among `ids`, which stay, empty. The cards stay where they are on screen, just above the Group. */
export const ungroup = (ids: string[]) =>
  commit((d) => {
    const out = d.cards.filter(
      (c) => c.group && (ids.includes(c.id) || ids.includes(c.group)),
    );
    if (!out.length) return d;
    return { ...d, cards: takeOut(d.cards, out) };
  });

/** Drops cards into a Group, or on the page when null, moved by `by` on screen: see `changePlace`. */
export const dropCards = (ids: string[], group: string | null, by: Point) =>
  commit((d) => ({ ...d, cards: changePlace(d.cards, ids, group, by) }));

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

/** Moves cards together, to where `to` puts the box around them. */
export const moveCards = (
  ids: string[],
  to: (box: Rect) => Partial<Rect>,
  key = "",
) =>
  placeCards(
    ids,
    (cards) => {
      const box = boundsOf(cards);
      const { x = box.x, y = box.y } = to(box);
      const [dx, dy] = [x - box.x, y - box.y];
      return cards.map((c) => ({ ...c, x: c.x + dx, y: c.y + dy }));
    },
    key && `${ids.join()}.${key}`,
  );

/** The page in the window as it is now, or a Group. */
const placeIn = (d: Doc, group: string | null) =>
  placeOf(d, group, insideBorder(windowSize(), d.frame.borders));

/** Gives cards new places, worked out from their present ones and where they all are, the page or a Group. */
const placeCards = (
  ids: string[],
  place: (cards: Rect[], area: Place) => Rect[],
  key = "",
) =>
  commit((d) => {
    const chosen = d.cards.filter((c) => ids.includes(c.id));
    // Undo took them away while their place was being typed.
    if (!chosen.length) return d;
    const area = placeIn(d, chosen[0].group);
    const places = place(chosen.map(rectOf), area);
    const moved = new Map(chosen.map((c, i) => [c, places[i]]));
    return {
      ...d,
      cards: d.cards.map((c) => {
        const to = moved.get(c);
        return to ? { ...c, ...to } : c;
      }),
    };
  }, key);

/** Where cards go along an axis: inside the padding. */
function spanOf({ W, H, padding }: Place, axis: "x" | "y"): [number, number] {
  const [top, right, bottom, left] = padding;
  return axis === "x" ? [left, W - right] : [top, H - bottom];
}

/** Lines cards up at one side, or the middle, of the box around them; cards that would pile up go a gap apart instead, kept inside the frame or their Group when they fit. */
export const alignCards = (ids: string[], axis: "x" | "y", to: Align) =>
  placeCards(ids, (cards, area) =>
    axis === "x"
      ? align(cards, axis, to, area.gapY, spanOf(area, "y"))
      : align(cards, axis, to, area.gapX, spanOf(area, "x")),
  );

/** Moves every card together to one side, or the middle, of the frame or of a Group, inside its padding. */
export function alignLayout(
  axis: "x" | "y",
  to: Align,
  group: string | null = null,
) {
  const doc = getDoc();
  const [start, end] = spanOf(placeIn(doc, group), axis);
  moveCards(
    freeCards(doc.cards, group).map((c) => c.id),
    (box) => ({
      [axis]: alignAt(axis === "x" ? box.w : box.h, to, start, end),
    }),
  );
}

/** Puts cards in one line, each a gap after the one before. */
export const distributeCards = (ids: string[], axis: "x" | "y") =>
  placeCards(ids, (cards, area) =>
    distribute(cards, axis, axis === "x" ? area.gapX : area.gapY),
  );

const editCard = (id: string, edit: (c: Card) => Card, key = "") =>
  commit(
    (d) => ({ ...d, cards: d.cards.map((c) => (c.id === id ? edit(c) : c)) }),
    key && `${id}.${key}`,
  );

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

/** Works out a change from the data a widget has now. Nothing changes in a card that holds another one. */
const withData = <T extends CardType>(
  c: Card,
  type: T,
  change: (data: CardData[T]) => Partial<CardData[T]>,
): Card =>
  c.type === type
    ? ({
        ...c,
        data: { ...c.data, ...change(c.data as CardData[T]) },
      } as Card)
    : c;

/** Changes a widget's data during normal use, as ticking a task: not added to the undo history. */
export const writeData = <T extends CardType>(
  type: T,
  id: string,
  change: (data: CardData[T]) => Partial<CardData[T]>,
) =>
  write((d) => ({
    ...d,
    cards: d.cards.map((c) => (c.id === id ? withData(c, type, change) : c)),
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
    withData(c, "shortcut", ({ sites }) => ({
      sites: sites.map((s) => (s.id === site ? { ...s, ...patch } : s)),
    })),
  );

/** Adds pictures to a card, after those it has by now: storing them takes a while. */
export const addPictures = (id: string, added: string[]) =>
  editCard(id, (c) =>
    withData(c, "pictures", ({ images }) => ({
      images: [...images, ...added.map(newPicture)],
    })),
  );

/** Adds a city to a world clock, after those it has by now: finding it takes a while. */
export const addCity = (id: string, city: City) =>
  editCard(id, (c) =>
    withData(c, "world-clock", ({ cities }) => ({ cities: [...cities, city] })),
  );

/** Adds songs to a card, after those it has by now: storing them takes a while. */
export const addSongs = (id: string, added: Song[]) =>
  editCard(id, (c) =>
    withData(c, "music", ({ songs }) => ({ songs: [...songs, ...added] })),
  );

/** The card's box in the shape of a sticker, width divided by height: as large and with the same center, so the selection goes around the sticker. It goes no further past the frame's padding than the card already did. */
function shapeFor(c: Card, ratio: number): Rect {
  const area = c.w * c.h;
  const w = Math.max(MIN_PX, Math.round(Math.sqrt(area * ratio)));
  const h = Math.max(MIN_PX, Math.round(Math.sqrt(area / ratio)));
  const within = placeIn(getDoc(), c.group);
  // Along an axis: centered, then pushed back in, the start before the end.
  const place = (at: number, size: number, next: number, axis: "x" | "y") => {
    const [start, end] = spanOf(within, axis);
    const centered = at + (size - next) / 2;
    const most = Math.max(at + size, end) - next;
    return Math.round(Math.max(Math.min(centered, most), Math.min(at, start)));
  };
  return { x: place(c.x, c.w, w, "x"), y: place(c.y, c.h, h, "y"), w, h };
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

/** Puts another widget in a card, with its default content. The card itself stays as it is, but a pet's bed has to stand on its bottom, and only a bed. What can't be in a Group leaves the one the card is in. */
export function setWidget(id: string, type: CardType) {
  const filled = (c: Card) =>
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
    }) as Card;
  commit((d) => {
    const cards = d.cards.map((c) => (c.id === id ? filled(c) : c));
    const out = cards.filter((c) => c.id === id && c.group && !canGroup(c));
    return { ...d, cards: takeOut(cards, out) };
  });
  // The card may have had a timer before.
  if (type === "focus") resetRun(id);
}

/** Puts a card above or below all the others in its place, the page or a Group. The stickers stuck to it, or to a card in it, come along: those above it stay just above, those under it just under. Those of a card in a Group stay: they are on the page. */
export const toLayer = (id: string, layer: "front" | "back") =>
  commit((d) => {
    const at = d.cards.findIndex((c) => c.id === id);
    const stickers = d.cards.filter((c) => {
      const card = d.cards.find((o) => o.id === lockOf(c)?.card);
      return card && (card.group ?? card.id) === id;
    });
    const under = stickers.filter((c) => d.cards.indexOf(c) < at);
    const above = stickers.filter((c) => d.cards.indexOf(c) > at);
    const moved = [...under, d.cards[at], ...above];
    const rest = d.cards.filter((c) => !moved.includes(c));
    const cards = layer === "front" ? [...rest, ...moved] : [...moved, ...rest];
    const { group } = d.cards[at];
    const inPlace = (all: Card[]) => all.filter((c) => c.group === group);
    const now = inPlace(d.cards);
    return inPlace(cards).every((c, i) => c === now[i]) ? d : { ...d, cards };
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

/** Changes the padding or the gaps of the page, or of a Group; cards placed by them follow. Counts from the start of the run of changes, so going back to the first number puts every card back. */
export const setSpacing = (
  patch: Partial<Pick<Frame, "padding" | "gapX" | "gapY">>,
  key: string,
  group: string | null = null,
) => {
  // Its cards follow in `commit`.
  if (group) return setStyle(group, patch, key);
  commit((d, base) => {
    const next = { ...d, frame: { ...d.frame, ...patch } };
    // Stuck stickers go with their cards instead.
    const free = freeCards(base.cards);
    const places = follow(free, placeIn(base, null), placeIn(next, null));
    return {
      ...next,
      cards: base.cards.map((c) => {
        const to = places[free.indexOf(c)];
        return !to || sameRect(c, to) ? c : { ...c, ...to };
      }),
    };
  }, `frame.${key}`);
};
