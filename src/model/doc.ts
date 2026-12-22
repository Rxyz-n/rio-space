import { COLS, cellsToPx, MIN_CELLS } from "@/layout/cells";
import { reachable } from "@/layout/place";
import type { Obj } from "@/utils";
import { clamp, isDark, newId, obj, textToHtml } from "@/utils";
import { LOGO_NAMES } from "./brands";
import { ownParts, PARTS, takeParts } from "./component";
import {
  BATTERY_LOOKS,
  BORDER_EDGES,
  BORDER_LOOKS,
  BORDER_PLACES,
  BORDER_SIDES,
  BUILT_IN,
  CLOCK_FACES,
  CORNERS,
  COUNTDOWN_LOOKS,
  CPU_RAM_LOOKS,
  DARK,
  DEFAULT_BEVEL,
  DEFAULT_BORDER,
  DEFAULT_DATA,
  DEFAULT_FRAME,
  DEFAULT_PALETTE,
  DEFAULT_SHADOW,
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
  LOGO_COLORS,
  MARQUEE_DIRECTIONS,
  MARQUEE_SLANTS,
  MAX_BORDERS,
  MAX_FILLS,
  MAX_MARQUEE_SPEED,
  MAX_NAME,
  MAX_OUTLINE,
  MAX_SCALE,
  MAX_SHADOWS,
  MAX_STOPS,
  MIN_PX,
  MIN_SCALE,
  newPhrase,
  newPicture,
  OVERFLOWS,
  PATTERNS,
  PICTURES_EVERY,
  PICTURES_LOOKS,
  PROGRESS_LOOKS,
  SHORTCUT_LOOKS,
  TODO_FILTERS,
  WEATHER_LOOKS,
} from "./constants";
import { MAX_MINUTES, MAX_ROUNDS } from "./focus";
import { MAX_COUNT } from "./progress";
import { isDay } from "./todo";
import type {
  Align,
  Border,
  Card,
  CardType,
  Component,
  CountdownDate,
  Cut,
  Doc,
  Fill,
  Four,
  Frame,
  IconChoice,
  ImageFill,
  MarqueePhrase,
  Palette,
  ProgressItem,
  Rect,
  Shadow,
  Site,
  Size,
  Stop,
  Style,
  Task,
} from "./types";

// ---- Reading untrusted data (imported files, data saved by older versions) ----

const num = (v: unknown, def: number, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) ? clamp(v, min, max) : def;
const int = (v: unknown, def: number, min: number, max: number) =>
  Math.round(num(v, def, min, max));
const percent = (v: unknown, def: number) => num(v, def, 0, 100);
const color = (v: unknown, def: string) =>
  typeof v === "string" && /^#[\da-f]{6}$/i.test(v) ? v : def;
/** A color that can be Auto, saved as "". */
const autoColor = (v: unknown, def: string) => (v === "" ? "" : color(v, def));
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
  scale: num(r.scale, 100, MIN_SCALE, MAX_SCALE),
  contrast: num(r.contrast, 100, 0, 200),
  ...cleanBase(r),
});

/** `auto`: whether a solid fill can be Auto, as on cards. */
function cleanFills(raw: unknown, def: Fill[], auto: boolean): Fill[] {
  if (!Array.isArray(raw)) return def;
  return raw.slice(0, MAX_FILLS).flatMap((item): Fill[] => {
    const r = obj(item);
    const base = cleanBase(r);
    if (r.type === "color")
      return [
        {
          type: "color",
          color: auto ? autoColor(r.color, DARK) : color(r.color, DARK),
          ...base,
        },
      ];
    if (r.type === "image") return [cleanImage(r)];
    if (r.type === "pattern")
      return [
        {
          type: "pattern",
          pattern: oneOf(r.pattern, PATTERNS, "dots"),
          color: color(r.color, DARK),
          scale: num(r.scale, 100, MIN_SCALE, MAX_SCALE),
          ...base,
        },
      ];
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

/** `old`: saved before a card could have several borders, when "bar" was a look of its own and `side` only placed it. */
function cleanBorder(raw: unknown, old = false): Border {
  const border = obj(raw);
  const def = DEFAULT_BORDER;
  const bar = old && border.look === "bar";
  return {
    look: bar ? "rgb" : oneOf(border.look, BORDER_LOOKS, def.look),
    width: num(border.width, def.width, 1, 100),
    color: color(border.color, def.color),
    stops:
      Array.isArray(border.stops) && border.stops.length >= 2
        ? cleanStops(border)
        : def.stops,
    glow: percent(border.glow, def.glow),
    side: bar
      ? oneOf(border.side, BORDER_SIDES, "bottom")
      : old
        ? "all"
        : oneOf(border.side, BORDER_PLACES, def.side),
    image: isId(border.image) ? border.image : "",
    tint: color(border.tint, def.tint),
    ratio: num(border.ratio, def.ratio, 0.01, 100),
    corner: num(border.corner, def.corner, 1, 50),
    edges: oneOf(border.edges, BORDER_EDGES, def.edges),
    inset: percent(border.inset, def.inset),
    visible: border.visible !== false,
  };
}

/** Reads `borders`, or the one `border` saved before there could be several: a width of 0 meant none. */
function cleanBorders({ borders, border }: Obj): Border[] {
  if (Array.isArray(borders))
    return borders.slice(0, MAX_BORDERS).map((b) => cleanBorder(b));
  const old = obj(border);
  return typeof old.width === "number" && old.width > 0
    ? [cleanBorder(old, true)]
    : [];
}

function cleanShadow(raw: unknown): Shadow {
  const r = obj(raw);
  if (r.type === "bevel") {
    const def = DEFAULT_BEVEL;
    return {
      type: "bevel",
      size: num(r.size, def.size, 1, 100),
      light: color(r.light, def.light),
      dark: color(r.dark, def.dark),
      visible: r.visible !== false,
    };
  }
  const def = DEFAULT_SHADOW;
  return {
    type: r.type === "inner" ? "inner" : "drop",
    x: num(r.x, def.x, -200, 200),
    y: num(r.y, def.y, -200, 200),
    blur: num(r.blur, def.blur, 0, 200),
    color: color(r.color, def.color),
    opacity: num(r.opacity, def.opacity, 1, 100),
    visible: r.visible !== false,
  };
}

/** Reads `shadows`, or the one `shadow` saved before there could be several: an opacity of 0 meant none. */
function cleanShadows({ shadows, shadow }: Obj): Shadow[] {
  if (Array.isArray(shadows))
    return shadows.slice(0, MAX_SHADOWS).map(cleanShadow);
  const old = obj(shadow);
  return typeof old.opacity === "number" && old.opacity > 0
    ? [cleanShadow({ ...old, type: "drop" })]
    : [];
}

const cleanCuts = (raw: unknown): Cut[] =>
  (Array.isArray(raw) ? raw : []).flatMap((item): Cut[] => {
    const r = obj(item);
    const side = oneOf(r.side, BORDER_SIDES, "top");
    const depth = num(r.depth, 6, 0, 1000);
    switch (r.type) {
      case "corner":
        return [
          {
            type: "corner",
            corner: oneOf(r.corner, CORNERS, "topLeft"),
            size: num(r.size, 24, 0, 1000),
          },
        ];
      case "notch":
        return [
          {
            type: "notch",
            side,
            at: percent(r.at, 50),
            width: num(r.width, 52, 0, 2000),
            depth,
          },
        ];
      case "recess":
        return [
          {
            type: "recess",
            side,
            from: percent(r.from, 30),
            to: percent(r.to, 70),
            depth,
          },
        ];
      default:
        return [];
    }
  });

function cleanFrame(raw: unknown): Frame {
  const r = obj(raw);
  const def = DEFAULT_FRAME;
  return {
    padding: four(r.padding, def.padding),
    gapX: num(r.gapX, def.gapX, 0, 1000),
    gapY: num(r.gapY, def.gapY, 0, 1000),
    fills: cleanFills(r.fills, def.fills, false),
    borders: cleanBorders(r),
    overflow: oneOf(r.overflow, OVERFLOWS, def.overflow),
  };
}

function cleanPalette(raw: unknown): Palette {
  const r = obj(raw);
  const def = DEFAULT_PALETTE;
  return {
    text: color(r.text, def.text),
    secondary: color(r.secondary, def.secondary),
    accent: color(r.accent, def.accent),
    card: color(r.card, def.card),
    alert: color(r.alert, def.alert),
    warning: color(r.warning, def.warning),
    positive: color(r.positive, def.positive),
  };
}

/** The digital font of earlier versions, no longer bundled. */
const OLD_LED_FONT = "DSEG7 Classic";

const gap = (v: unknown) => (typeof v === "number" ? num(v, 0, 0, 1000) : null);

function cleanStyle(raw: unknown): Style {
  const r = obj(raw);
  const text = obj(r.text);
  const def = DEFAULT_STYLE;
  return {
    fills: cleanFills(r.fills, def.fills, true),
    opacity: percent(r.opacity, def.opacity),
    borders: cleanBorders(r),
    radius: four(r.radius, def.radius),
    cuts: cleanCuts(r.cuts),
    shadows: cleanShadows(r),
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
      color: autoColor(text.color, def.text.color),
      secondary: color(text.secondary, ""),
      accent: autoColor(text.accent, def.text.accent),
      align: oneOf(text.align, ALIGNS, def.text.align),
      valign: oneOf(text.valign, ALIGNS, def.text.valign),
      trim: text.trim === true,
      outline: int(text.outline, def.text.outline, 0, MAX_OUTLINE),
      outlineColor: color(text.outlineColor, def.text.outlineColor),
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

/** Marquees used to keep their words as text, one phrase a line. */
function cleanPhrases({ phrases, text }: Obj): MarqueePhrase[] {
  if (!Array.isArray(phrases))
    return typeof text === "string"
      ? text
          .split("\n")
          .filter((line) => line.trim())
          .map((line) => newPhrase(newId(), line.trim()))
      : DEFAULT_DATA.marquee.phrases;
  return phrases.map((item) => {
    const r = obj(item);
    return {
      id: isId(r.id) ? r.id : newId(),
      text: typeof r.text === "string" ? r.text : "",
      color: color(r.color, ""),
      outline: int(r.outline, 0, 0, MAX_OUTLINE),
      outlineColor: color(r.outlineColor, ""),
    };
  });
}

const cleanIcon = ({ icon, logo, image }: Obj): IconChoice => ({
  icon: typeof icon === "string" ? icon : "",
  logo: oneOf(logo, LOGO_NAMES, ""),
  image: isId(image) ? image : "",
});

/** Shortcuts used to have only one site, saved right in the data. */
const cleanSites = (data: Obj): Site[] =>
  (Array.isArray(data.sites) && data.sites.length ? data.sites : [data]).map(
    (item) => {
      const r = obj(item);
      return {
        id: isId(r.id) ? r.id : newId(),
        title: typeof r.title === "string" ? r.title : "",
        url: typeof r.url === "string" ? r.url : "",
        ...cleanIcon(r),
      };
    },
  );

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
    return { ...data, face: oneOf(src.face, CLOCK_FACES, "text") };
  if (type === "countdown")
    return {
      look: oneOf(src.look, COUNTDOWN_LOOKS, "number"),
      dates: cleanDates(src.dates),
    };
  if (type === "weather")
    return { ...data, look: oneOf(src.look, WEATHER_LOOKS, "forecast") };
  // Greetings saved before there were scenes stay as text.
  if (type === "greeting")
    return { ...data, look: oneOf(src.look, GREETING_LOOKS, "text") };
  if (type === "shortcut")
    return {
      ...data,
      look: oneOf(src.look, SHORTCUT_LOOKS, "grid"),
      color: oneOf(src.color, LOGO_COLORS, "tiles"),
      sites: cleanSites(src),
    };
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
  // Saved without anything before there were several looks.
  if (type === "cpu-ram")
    return { look: oneOf(src.look, CPU_RAM_LOOKS, "graph") };
  if (type === "battery")
    return { look: oneOf(src.look, BATTERY_LOOKS, "cell") };
  if (type === "search")
    return {
      ...data,
      // Search boxes used to have only logos, saved as `icon`.
      ...cleanIcon(typeof src.logo === "string" ? src : { logo: src.icon }),
    };
  if (type === "marquee")
    return {
      ...data,
      phrases: cleanPhrases(src),
      speed: int(src.speed, DEFAULT_DATA.marquee.speed, 1, MAX_MARQUEE_SPEED),
      direction: oneOf(src.direction, MARQUEE_DIRECTIONS, "left"),
      slant: oneOf(src.slant, MARQUEE_SLANTS, "flat"),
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

/** Where a card saved before version 4 had its content: some widgets ignored its vertical alignment. */
function oldValign({ type, data, style }: Card): Align {
  const { gapY, text } = style;
  switch (type) {
    case "calendar":
    case "note":
    case "todo":
    case "progress":
      return "start";
    case "games":
      if (data.look !== "spotlight") return "start";
      return gapY === null ? "center" : text.valign;
    case "weather":
      return data.look === "scene" || gapY === null ? "start" : text.valign;
    case "countdown":
      return data.look === "list" ? "start" : text.valign;
    case "focus":
      return gapY === null ? "center" : text.valign;
    case "cpu-ram":
      return "center";
    case "shortcut":
      if (data.sites.length === 1)
        return data.showTitle ? text.valign : "center";
      if (data.look === "list") return "start";
      return gapY === null ? "center" : text.valign;
    default:
      return text.valign;
  }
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
  // Written by toSaved. Cards saved before they could have parts of their own don't have it. "border" and "shadow" were the parts before there could be several.
  const own = (Array.isArray(r.own) ? r.own : []).map((p) =>
    p === "border" ? "borders" : p === "shadow" ? "shadows" : p,
  );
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

/** Ids of the images used as fills, borders and icons, which the page waits for before it shows. */
export const lookImageIds = (doc: Doc): string[] => {
  // The built-in components only have images that come with the app.
  const own = doc.components.filter((c) => !BUILT_IN.includes(c));
  const styles = [...own, ...doc.cards].map((c) => c.style);
  return [
    ...[doc.frame, ...styles]
      .flatMap((s) => s.fills)
      .map((f) => (f.type === "image" ? f.image : "")),
    ...[doc.frame, ...styles].flatMap((s) => s.borders.map((b) => b.image)),
    ...doc.cards.flatMap((c) =>
      c.type === "shortcut"
        ? c.data.sites.map((s) => s.image)
        : c.type === "search"
          ? [c.data.image]
          : [],
    ),
  ].filter(Boolean);
};

/** Ids of the frames around cards and the window, which have to be drawn together with what they go around. */
export const frameIds = (doc: Doc): string[] =>
  [doc.frame, ...doc.cards.map((c) => c.style)]
    .flatMap((s) => s.borders)
    .filter((b) => b.look === "image" && b.visible && b.image)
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

/** The text color and the fill of new cards before there was a palette, which are now Auto. */
const OLD_TEXT = LIGHT;
const OLD_CARD = DEFAULT_PALETTE.card;

/** Before version 5, a card without a component had its own colors. Those that new cards had become Auto, and the accent color, which only components keep now, follows the page. */
const oldCardColors = (style: Style): Style => ({
  ...style,
  fills: style.fills.map((f) =>
    f.type === "color" && f.color.toLowerCase() === OLD_CARD
      ? { ...f, color: "" }
      : f,
  ),
  text: {
    ...style.text,
    color: style.text.color.toLowerCase() === OLD_TEXT ? "" : style.text.color,
    accent: "",
  },
});

/** Before version 5, a component without an accent color left its widgets their own colors. It gets the page's default, or its text color where that would be hard to read. */
function oldComponentColors(c: Component): Component {
  const { text } = c.style;
  if (BUILT_IN.includes(c) || text.accent) return c;
  const accent = isDark(text.color) ? text.color : DEFAULT_PALETTE.accent;
  return { ...c, style: { ...c.style, text: { ...text, accent } } };
}

/** Builds a valid Doc from any data. Returns null if it isn't a layout. `size`: the window, which a layout saved in cells is made to fill. */
export function parseDoc(raw: unknown, size: Size): Doc | null {
  const r = obj(raw);
  const { version } = r;
  if (
    (version !== 2 && version !== 3 && version !== 4 && version !== 5) ||
    !Array.isArray(r.cards)
  )
    return null;
  const frame = cleanFrame(r.frame);
  const fromCells = version === 2 ? cellsToPx(frame, size) : null;
  const old = version !== 5;
  const components = cleanComponents(r.components).map((c) =>
    old ? oldComponentColors(c) : c,
  );
  const seen = new Set<string>();
  const cards: Card[] = [];
  for (const item of r.cards.slice(0, 500)) {
    const card = cleanCard(item, components, fromCells);
    if (!card) continue;
    if (version !== 4 && old)
      card.style = {
        ...card.style,
        text: { ...card.style.text, valign: oldValign(card) },
      };
    if (old && !card.component) card.style = oldCardColors(card.style);
    if (seen.has(card.id)) card.id = newId();
    seen.add(card.id);
    cards.push(card);
  }
  return {
    version: 5,
    frame,
    palette: cleanPalette(r.palette),
    components,
    cards,
  };
}
