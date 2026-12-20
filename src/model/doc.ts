import { COLS, cellsToPx, MIN_CELLS } from "@/layout/cells";
import { reachable } from "@/layout/place";
import type { Obj } from "@/utils";
import { clamp, newId, obj, textToHtml } from "@/utils";
import { ownParts, PARTS, takeParts } from "./component";
import {
  BORDER_EDGES,
  BORDER_LOOKS,
  BORDER_SIDES,
  BUILT_IN,
  CLOCK_FACES,
  COUNTDOWN_LOOKS,
  COUNTDOWN_PAIRS,
  DARK,
  DEFAULT_DATA,
  DEFAULT_FRAME,
  DEFAULT_SIZE,
  DEFAULT_STYLE,
  FAR_PX,
  FOCUS_LOOKS,
  GAMES_LOOKS,
  GRADIENT_SHAPES,
  GREETING_LOOKS,
  IMAGE_FITS,
  isBuiltIn,
  LED_FONT,
  LIGHT,
  MAX_FILLS,
  MAX_NAME,
  MAX_STOPS,
  MIN_PX,
  newPicture,
  OVERFLOWS,
  PICTURES_EVERY,
  PICTURES_LOOKS,
  PROGRESS_LOOKS,
  SYSTEM_LOOKS,
  TODO_FILTERS,
  WEATHER_LOOKS,
} from "./constants";
import { MAX_MINUTES, MAX_ROUNDS } from "./focus";
import { MAX_COUNT } from "./progress";
import { SEARCH_ICONS } from "./search";
import { isDay } from "./todo";
import type {
  Align,
  Card,
  CardData,
  CardType,
  Component,
  CountdownDate,
  CountdownPart,
  Doc,
  Fill,
  Four,
  Frame,
  ImageFill,
  PartLook,
  ProgressItem,
  Rect,
  Size,
  Stop,
  Style,
  SystemLook,
  SystemPart,
  Task,
  WidgetPart,
} from "./types";

// ---- Reading untrusted data (imported files, data saved by older versions) ----

const num = (v: unknown, def: number, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) ? clamp(v, min, max) : def;
const int = (v: unknown, def: number, min: number, max: number) =>
  Math.round(num(v, def, min, max));
const percent = (v: unknown, def: number) => num(v, def, 0, 100);
const color = (v: unknown, def: string) =>
  typeof v === "string" && /^#[\da-f]{6}$/i.test(v) ? v : def;
/** `options`: a record, so TypeScript reports an option that is missing here. */
const oneOf = <T extends string>(
  v: unknown,
  options: Record<T, unknown>,
  def: T,
) => (typeof v === "string" && Object.hasOwn(options, v) ? (v as T) : def);
const four = (v: unknown, def: Four): Four =>
  def.map((d, i) =>
    num(Array.isArray(v) ? v[i] : undefined, d, 0, 1000),
  ) as Four;

const ALIGNS: Record<Align, true> = { start: true, center: true, end: true };
const isAlign = (v: unknown): v is Align =>
  typeof v === "string" && Object.hasOwn(ALIGNS, v);
export const isId = (v: unknown): v is string =>
  typeof v === "string" && /^[\w-]{1,40}$/.test(v);

/** Gradients used to have only two colors, saved as `from` and `to`. */
function cleanStops({ stops, from, to }: Obj): Stop[] {
  if (Array.isArray(stops) && stops.length >= 2)
    return stops.slice(0, MAX_STOPS).map((item, i) => {
      const r = obj(item);
      return {
        color: color(r.color, DARK),
        opacity: percent(r.opacity, 100),
        at: percent(r.at, i ? 100 : 0),
      };
    });
  return [
    { color: color(from, DARK), opacity: 100, at: 0 },
    { color: color(to, LIGHT), opacity: 100, at: 100 },
  ];
}

const cleanBase = (r: Obj) => ({
  opacity: percent(r.opacity, 100),
  visible: r.visible !== false,
});

const cleanImage = (r: Obj): ImageFill => ({
  type: "image",
  image: isId(r.image) ? r.image : "",
  fit: oneOf(r.fit, IMAGE_FITS, "fill"),
  x: percent(r.x, 50),
  y: percent(r.y, 50),
  blur: num(r.blur, 0, 0, 100),
  ...cleanBase(r),
});

function cleanFills(raw: unknown, def: Fill[]): Fill[] {
  if (!Array.isArray(raw)) return def;
  return raw.slice(0, MAX_FILLS).flatMap((item): Fill[] => {
    const r = obj(item);
    const base = cleanBase(r);
    if (r.type === "color")
      return [{ type: "color", color: color(r.color, DARK), ...base }];
    if (r.type === "image") return [cleanImage(r)];
    if (r.type !== "gradient") return [];
    return [
      {
        type: "gradient",
        shape: oneOf(r.shape, GRADIENT_SHAPES, "linear"),
        angle: num(r.angle, 180, 0, 360),
        stops: cleanStops(r),
        ...base,
      },
    ];
  });
}

function cleanFrame(raw: unknown): Frame {
  const r = obj(raw);
  const def = DEFAULT_FRAME;
  return {
    padding: four(r.padding, def.padding),
    gapX: num(r.gapX, def.gapX, 0, 1000),
    gapY: num(r.gapY, def.gapY, 0, 1000),
    fills: cleanFills(r.fills, def.fills),
  };
}

/** The digital font of earlier versions, no longer bundled. */
const OLD_LED_FONT = "DSEG7 Classic";

const gap = (v: unknown) => (typeof v === "number" ? num(v, 0, 0, 1000) : null);

function cleanStyle(raw: unknown): Style {
  const r = obj(raw);
  const border = obj(r.border);
  const shadow = obj(r.shadow);
  const text = obj(r.text);
  const def = DEFAULT_STYLE;
  return {
    fills: cleanFills(r.fills, def.fills),
    opacity: percent(r.opacity, def.opacity),
    border: {
      look: oneOf(border.look, BORDER_LOOKS, def.border.look),
      width: num(border.width, def.border.width, 0, 100),
      color: color(border.color, def.border.color),
      stops:
        Array.isArray(border.stops) && border.stops.length >= 2
          ? cleanStops(border)
          : def.border.stops,
      glow: percent(border.glow, def.border.glow),
      side: oneOf(border.side, BORDER_SIDES, def.border.side),
      image: isId(border.image) ? border.image : "",
      ratio: num(border.ratio, def.border.ratio, 0.01, 100),
      corner: num(border.corner, def.border.corner, 1, 50),
      edges: oneOf(border.edges, BORDER_EDGES, def.border.edges),
      inset: percent(border.inset, def.border.inset),
    },
    radius: four(r.radius, def.radius),
    shadow: {
      x: num(shadow.x, def.shadow.x, -200, 200),
      y: num(shadow.y, def.shadow.y, -200, 200),
      blur: num(shadow.blur, def.shadow.blur, 0, 200),
      color: color(shadow.color, def.shadow.color),
      opacity: percent(shadow.opacity, def.shadow.opacity),
    },
    blur: num(r.blur, def.blur, 0, 100),
    padding: four(r.padding, def.padding),
    gapX: gap(r.gapX),
    gapY: gap(r.gapY),
    text: {
      font:
        text.font === OLD_LED_FONT
          ? LED_FONT
          : typeof text.font === "string"
            ? text.font
            : def.text.font,
      size: num(text.size, def.text.size, 10, 500),
      lineHeight: num(text.lineHeight, def.text.lineHeight, 50, 300),
      weight: num(text.weight, def.text.weight, 100, 900),
      color: color(text.color, def.text.color),
      accent: color(text.accent, def.text.accent),
      align: oneOf(text.align, ALIGNS, def.text.align),
      valign: oneOf(text.valign, ALIGNS, def.text.valign),
      trim: text.trim === true,
    },
    overflow: oneOf(r.overflow, OVERFLOWS, def.overflow),
  };
}

const PRIORITIES = { 0: 0, 1: 1, 2: 2, 3: 3 } as const;

const cleanTasks = (raw: unknown): Task[] =>
  (Array.isArray(raw) ? raw : []).flatMap((item) => {
    const { id, title, priority, due, done } = obj(item);
    if (typeof title !== "string" || !title.trim()) return [];
    return {
      id: isId(id) ? id : newId(),
      title,
      priority: PRIORITIES[priority as keyof typeof PRIORITIES] ?? 0,
      due: isDay(due) ? due : "",
      done: done === true,
    };
  });

const cleanDates = (raw: unknown): CountdownDate[] =>
  (Array.isArray(raw) ? raw : []).map((item) => {
    const { id, title, day } = obj(item);
    return {
      id: isId(id) ? id : newId(),
      title: typeof title === "string" ? title : "",
      day: isDay(day) ? day : "",
    };
  });

const cleanItems = (raw: unknown): ProgressItem[] =>
  (Array.isArray(raw) ? raw : []).flatMap((item) => {
    const { id, title, done, total: rawTotal } = obj(item);
    if (typeof title !== "string" || !title.trim()) return [];
    const total = int(rawTotal, 0, 0, MAX_COUNT);
    return {
      id: isId(id) ? id : newId(),
      title,
      done: int(done, 0, 0, total || MAX_COUNT),
      total,
    };
  });

/** Pictures used to be saved as only their image ids. */
function cleanPictures(raw: unknown): ImageFill[] {
  const pictures = new Map<string, ImageFill>();
  for (const item of Array.isArray(raw) ? raw : []) {
    const picture = isId(item) ? newPicture(item) : cleanImage(obj(item));
    if (picture.image && !pictures.has(picture.image))
      pictures.set(picture.image, picture);
  }
  return [...pictures.values()];
}

function cleanOwn(raw: unknown): Partial<PartLook> {
  const {
    font,
    weight,
    color: hex,
    opacity,
    size,
    lineHeight,
    align,
    valign,
    trim,
  } = obj(raw);
  const own: Partial<PartLook> = {};
  if (typeof font === "string") own.font = font;
  if (typeof weight === "number") own.weight = num(weight, 400, 100, 900);
  if (color(hex, "")) own.color = color(hex, "");
  if (typeof opacity === "number") own.opacity = percent(opacity, 100);
  if (typeof size === "number") own.size = num(size, 100, 10, 500);
  if (typeof lineHeight === "number")
    own.lineHeight = num(lineHeight, 100, 50, 300);
  if (isAlign(align)) own.align = align;
  if (isAlign(valign)) own.valign = valign;
  if (typeof trim === "boolean") own.trim = trim;
  return own;
}

/** Every known part once, in the order they were saved. `known`: used as they are when they weren't. */
function cleanParts<Id extends string>(
  raw: unknown,
  known: WidgetPart<Id>[],
): WidgetPart<Id>[] {
  const saved = (Array.isArray(raw) ? raw : []).map(obj);
  const order = new Set([...saved, ...known].map((p) => p.id));
  return [...order].flatMap((id) => {
    const def = known.find((p) => p.id === id);
    const part = saved.find((p) => p.id === id);
    if (!def) return [];
    if (!part) return def;
    return {
      id: def.id,
      visible: part.visible !== false,
      own: cleanOwn(part.own),
    };
  });
}

/** Processor and memory used to be the parts, each with a look for everything in it. Now both share the look of each thing they show: this is what one of those becomes. */
function splitLook(
  { color, opacity = 100, align, valign, ...text }: Partial<PartLook>,
  look: SystemLook,
): WidgetPart<SystemPart>[] {
  const card = look === "graph" ? 100 : 70;
  return DEFAULT_DATA.system.parts.map((p) => ({
    ...p,
    own: {
      ...(p.id !== "graph" && text),
      ...(color && { color }),
      ...(opacity !== 100 && {
        opacity:
          p.id === "label" ? Math.round((opacity * card) / 100) : opacity,
      }),
    },
  }));
}

function cleanSystem(src: Obj): CardData["system"] {
  // Saved without anything before there were several looks.
  const look = oneOf(src.look, SYSTEM_LOOKS, "graph");
  const { parts } = DEFAULT_DATA.system;
  const old = (Array.isArray(src.parts) ? src.parts : [])
    .map(obj)
    .filter((p) => p.id === "cpu" || p.id === "ram");
  if (!old.length) return { look, parts: cleanParts(src.parts, parts) };
  // Where both had a change, the first one shown wins.
  const own = Object.assign(
    {},
    ...old
      .filter((p) => p.visible !== false)
      .map((p) => cleanOwn(p.own))
      .reverse(),
  );
  return { look, parts: splitLook(own, look) };
}

/** The title and date used to be one part, "event", and the number and unit another, "count". */
function cleanCountdownParts(raw: unknown): WidgetPart<CountdownPart>[] {
  const saved = (Array.isArray(raw) ? raw : []).map(obj).flatMap((part) => {
    const old = ["event", "count"].indexOf(part.id as string);
    if (old < 0) return [part];
    const own = cleanOwn(part.own);
    const { opacity = 100 } = own;
    const [first, second] = COUNTDOWN_PAIRS[old];
    // The date and the unit are fainter by themselves.
    const fainter = { ...own, opacity: Math.round(opacity * 0.7) };
    return [
      { ...part, id: first, own },
      { ...part, id: second, own: opacity === 100 ? own : fainter },
    ];
  });
  const parts = cleanParts(saved, DEFAULT_DATA.countdown.parts);
  const pairs = new Set(
    parts.map((p) => COUNTDOWN_PAIRS.find((pair) => pair.includes(p.id))!),
  );
  return [...pairs].flatMap((pair) => {
    const [first, second] = pair.map((id) => parts.find((p) => p.id === id)!);
    const { align, valign } = first.own;
    const { align: _, valign: __, ...own } = second.own;
    return [
      first,
      {
        ...second,
        own: { ...own, ...(align && { align }), ...(valign && { valign }) },
      },
    ];
  });
}

/** Picks from `raw` the keys a widget has, when they have the right type. */
function cleanData(raw: unknown, type: CardType): object {
  const src = obj(raw);
  const data = Object.fromEntries(
    Object.entries(DEFAULT_DATA[type]).map(([key, def]) => [
      key,
      typeof src[key] === typeof def ? src[key] : def,
    ]),
  );
  if (type === "clock")
    return {
      ...data,
      face: oneOf(src.face, CLOCK_FACES, "text"),
      // Clocks used to have only a switch for their date, saved as `showDate`.
      parts: cleanParts(
        src.parts,
        DEFAULT_DATA.clock.parts.map((p) =>
          p.id === "date" ? { ...p, visible: src.showDate !== false } : p,
        ),
      ),
    };
  if (type === "countdown")
    return {
      look: oneOf(src.look, COUNTDOWN_LOOKS, "number"),
      dates: cleanDates(src.dates),
      parts: cleanCountdownParts(src.parts),
    };
  if (type === "weather")
    return {
      ...data,
      look: oneOf(src.look, WEATHER_LOOKS, "forecast"),
      parts: cleanParts(src.parts, DEFAULT_DATA.weather.parts),
    };
  // Greetings saved before there were scenes stay as text.
  if (type === "greeting")
    return { ...data, look: oneOf(src.look, GREETING_LOOKS, "text") };
  // Notes used to be plain text, saved as `text`.
  if (type === "note" && typeof src.html !== "string")
    return { html: typeof src.text === "string" ? textToHtml(src.text) : "" };
  if (type === "todo")
    return {
      tasks: cleanTasks(src.tasks),
      filter: oneOf(src.filter, TODO_FILTERS, "all"),
    };
  if (type === "progress")
    return {
      ...data,
      look: oneOf(src.look, PROGRESS_LOOKS, "bars"),
      items: cleanItems(src.items),
    };
  if (type === "games") return { look: oneOf(src.look, GAMES_LOOKS, "list") };
  if (type === "focus") {
    const { work, rest, longRest, rounds } = DEFAULT_DATA.focus;
    return {
      look: oneOf(src.look, FOCUS_LOOKS, "digits"),
      work: int(src.work, work, 1, MAX_MINUTES),
      rest: int(src.rest, rest, 1, MAX_MINUTES),
      longRest: int(src.longRest, longRest, 1, MAX_MINUTES),
      rounds: int(src.rounds, rounds, 1, MAX_ROUNDS),
    };
  }
  if (type === "pictures")
    return {
      ...data,
      look: oneOf(src.look, PICTURES_LOOKS, "full"),
      images: cleanPictures(src.images),
      every: oneOf(src.every, PICTURES_EVERY, "tab"),
    };
  if (type === "system") return cleanSystem(src);
  if (type === "search")
    return {
      ...data,
      icon: oneOf(src.icon, SEARCH_ICONS, "magnifier"),
      parts: cleanParts(src.parts, DEFAULT_DATA.search.parts),
    };
  return data;
}

type FromCells = ((r: Rect) => Rect) | null;

/** Version 2 saved places in cells, except for cards that ignored the grid (`free`). */
function cleanRect(r: Obj, type: CardType, fromCells: FromCells): Rect {
  if (fromCells && r.free !== true) {
    const w = num(r.w, 8, MIN_CELLS, COLS);
    return fromCells({
      x: num(r.x, 0, 0, COLS - w),
      y: num(r.y, 0, 0, 500),
      w,
      h: num(r.h, 8, MIN_CELLS, 200),
    });
  }
  const size = DEFAULT_SIZE[type];
  return {
    x: num(r.x, 0, -FAR_PX, FAR_PX),
    y: num(r.y, 0, -FAR_PX, FAR_PX),
    w: num(r.w, size.w, MIN_PX, FAR_PX),
    h: num(r.h, size.h, MIN_PX, FAR_PX),
  };
}

function cleanComponents(raw: unknown): Component[] {
  const components = new Map<string, Component>();
  for (const item of Array.isArray(raw) ? raw.slice(0, 100) : []) {
    const r = obj(item);
    if (!isId(r.id) || components.has(r.id)) continue;
    const name = typeof r.name === "string" ? r.name.trim() : "";
    components.set(r.id, {
      id: r.id,
      name: name.slice(0, MAX_NAME) || "Component",
      style: cleanStyle(r.style),
    });
  }
  return [
    ...BUILT_IN.map((c) => components.get(c.id) ?? c),
    ...[...components.values()].filter((c) => !isBuiltIn(c.id)),
  ];
}

function cleanCard(
  raw: unknown,
  components: Component[],
  fromCells: FromCells,
): Card | null {
  const r = obj(raw);
  const type = r.type as CardType;
  if (typeof type !== "string" || !Object.hasOwn(DEFAULT_DATA, type))
    return null;
  const component = components.find((c) => c.id === r.component);
  const style = cleanStyle(r.style);
  // Written by toSaved. Cards saved before they could have parts of their own don't have it.
  const own = Array.isArray(r.own) ? r.own : [];
  return {
    id: isId(r.id) ? r.id : newId(),
    type,
    ...reachable(cleanRect(r, type, fromCells)),
    component: component?.id ?? null,
    style: component
      ? takeParts(
          component.style,
          style,
          PARTS.filter((p) => own.includes(p)),
        )
      : style,
    data: cleanData(r.data, type),
  } as Card;
}

/** Ids of the images used as fills and borders, which the page waits for before it shows. */
export const lookImageIds = (doc: Doc): string[] => {
  // The built-in components only have images that come with the app.
  const own = doc.components.filter((c) => !BUILT_IN.includes(c));
  const styles = [...own, ...doc.cards].map((c) => c.style);
  return [
    ...[doc.frame, ...styles]
      .flatMap((s) => s.fills)
      .map((f) => (f.type === "image" ? f.image : "")),
    ...styles.map((s) => s.border.image),
  ].filter(Boolean);
};

/** Ids of the frames around cards, which have to be drawn together with their card. */
export const frameIds = (doc: Doc): string[] =>
  doc.cards
    .map((c) => c.style.border)
    .filter((b) => b.look === "image" && b.width > 0 && b.image)
    .map((b) => b.image);

/** Ids of the images that show in these fills. */
export const shownImageIds = (fills: Fill[]): string[] =>
  fills.flatMap((f) =>
    f.type === "image" && f.visible && f.image ? [f.image] : [],
  );

/** Ids of every image in use. */
export const imageIds = (doc: Doc): string[] => [
  ...lookImageIds(doc),
  ...doc.cards.flatMap((c) =>
    c.type === "pictures" ? c.data.images.map((p) => p.image) : [],
  ),
];

/** What to save. An unchanged built-in component is left out, so parseDoc always adds its current version. Cards that follow a component list the parts they have on their own in `own`; the rest is read from the component. */
export const toSaved = (doc: Doc): Doc => ({
  ...doc,
  components: doc.components.filter((c) => !BUILT_IN.includes(c)),
  cards: doc.cards.map((card) => {
    const component = doc.components.find((c) => c.id === card.component);
    return component
      ? { ...card, own: ownParts(card.style, component.style) }
      : card;
  }),
});

/** Builds a valid Doc from any data. Returns null if it isn't a layout. `size`: the window, which a layout saved in cells is made to fill. */
export function parseDoc(raw: unknown, size: Size): Doc | null {
  const r = obj(raw);
  if ((r.version !== 2 && r.version !== 3) || !Array.isArray(r.cards))
    return null;
  const frame = cleanFrame(r.frame);
  const fromCells = r.version === 2 ? cellsToPx(frame, size) : null;
  const components = cleanComponents(r.components);
  const seen = new Set<string>();
  const cards: Card[] = [];
  for (const item of r.cards.slice(0, 500)) {
    const card = cleanCard(item, components, fromCells);
    if (!card) continue;
    if (seen.has(card.id)) card.id = newId();
    seen.add(card.id);
    cards.push(card);
  }
  return {
    version: 3,
    frame,
    components,
    cards,
  };
}
