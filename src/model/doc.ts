import { MAX_MINUTES, MAX_ROUNDS } from "@/components/widgets/focus/model";
import { FLAT_WAVE, WAVE_PARTS } from "@/components/widgets/music/model";
import { MAX_COUNT } from "@/components/widgets/progress/model";
import {
  GACHA,
  MAX_POINT_MINUTES,
  MAX_STAMINA,
} from "@/components/widgets/stamina/model";
import { isZone } from "@/components/widgets/world-clock/model";
import type { Obj } from "@/utils";
import { clamp, list, newId, obj } from "@/utils";
import { isDay } from "@/utils/date";
import { LOGO_NAMES } from "./brands";
import { ownParts, PARTS, takeParts } from "./component";
import {
  AIRING_COUNTRIES,
  AIRING_FANS,
  AIRING_FORMATS,
  AIRING_LOOKS,
  BATTERY_LOOKS,
  BED_LOOKS,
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
  DEFAULT_EFFECT,
  DEFAULT_FRAME,
  DEFAULT_PALETTE,
  DEFAULT_SHADOW,
  DEFAULT_SIZE,
  DEFAULT_STYLE,
  EFFECT_AMOUNTS,
  EFFECTS,
  FAR_PX,
  FOCUS_LOOKS,
  GAMES_LOOKS,
  GRADIENT_SHAPES,
  GREETING_LOOKS,
  HABITS_LOOKS,
  IMAGE_FITS,
  isBuiltIn,
  LABEL_LOOKS,
  LED_EFFECTS,
  LIGHT,
  LOGO_COLORS,
  MARQUEE_DIRECTIONS,
  MARQUEE_SLANTS,
  MAX_BORDERS,
  MAX_EFFECT_SPEED,
  MAX_FILLS,
  MAX_HOLD,
  MAX_MARQUEE_SPEED,
  MAX_NAME,
  MAX_OUTLINE,
  MAX_ROTATE,
  MAX_SCALE,
  MAX_SHADOWS,
  MAX_STOPS,
  MIN_EFFECT_SPEED,
  MIN_PX,
  MIN_SCALE,
  MUSIC_LOOKS,
  OVERFLOWS,
  PATTERNS,
  PET_MOODS,
  PICTURES_EVERY,
  PICTURES_LOOKS,
  PROGRESS_LOOKS,
  SHORTCUT_LOOKS,
  STAMINA_LOOKS,
  STAMINA_SHAPES,
  TODO_FILTERS,
  WEATHER_LOOKS,
  WORLD_CLOCK_LOOKS,
} from "./constants";
import { settle } from "./lock";
import { STICKER_NAMES } from "./stickers";
import type {
  Align,
  Border,
  Card,
  CardData,
  CardType,
  City,
  Component,
  CountdownDate,
  Cut,
  Doc,
  Effect,
  Fill,
  Four,
  Frame,
  Habit,
  IconChoice,
  ImageFill,
  Lock,
  MarqueePhrase,
  Palette,
  ProgressItem,
  Rect,
  Shadow,
  Site,
  Song,
  StaminaGame,
  Stop,
  Style,
  Task,
} from "./types";

// ---- Reading untrusted data (imported files, saved layouts) ----

const num = (v: unknown, def: number, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) ? clamp(v, min, max) : def;
const int = (v: unknown, def: number, min: number, max: number) =>
  Math.round(num(v, def, min, max));
const str = (v: unknown, def = "") => (typeof v === "string" ? v : def);
const percent = (v: unknown, def: number) => num(v, def, 0, 100);
/** "#rrggbb", or "#rrggbbaa" when see-through. */
const color = (v: unknown, def: string) =>
  typeof v === "string" && /^#[\da-f]{6}([\da-f]{2})?$/i.test(v) ? v : def;
/** A color that can be Auto, saved as "". */
const autoColor = (v: unknown, def: string) => (v === "" ? "" : color(v, def));
/** `options`: a record, so TypeScript reports an option that is missing here. */
const oneOf = <T extends string>(
  v: unknown,
  options: Record<T, unknown>,
  def: T,
) => (typeof v === "string" && Object.hasOwn(options, v) ? (v as T) : def);
const four = (v: unknown, def: Four): Four =>
  def.map((d, i) => num(list(v)[i], d, 0, 1000)) as Four;

const ALIGNS: Record<Align, true> = { start: true, center: true, end: true };
export const isId = (v: unknown): v is string =>
  typeof v === "string" && /^[\w-]{1,40}$/.test(v);
/** Its own id, or a new one. */
const idOf = (v: unknown) => (isId(v) ? v : newId());
/** Id of a saved image, "" for none. */
const imageId = (v: unknown) => (isId(v) ? v : "");

function cleanStops(
  stops: unknown,
  def: Stop[] = [
    { color: DARK, opacity: 100, at: 0 },
    { color: LIGHT, opacity: 100, at: 100 },
  ],
): Stop[] {
  if (!Array.isArray(stops) || stops.length < 2) return def;
  return stops.slice(0, MAX_STOPS).map((item, i) => {
    const r = obj(item);
    return {
      color: color(r.color, DARK),
      opacity: percent(r.opacity, 100),
      at: percent(r.at, i ? 100 : 0),
    };
  });
}

const cleanBase = (r: Obj) => ({
  opacity: percent(r.opacity, 100),
  visible: r.visible !== false,
});

const cleanImage = (r: Obj): ImageFill => ({
  type: "image",
  image: imageId(r.image),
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
        stops: cleanStops(r.stops),
        ...base,
      },
    ];
  });
}

function cleanEffect(raw: unknown): Effect {
  const r = obj(raw);
  const def = DEFAULT_EFFECT;
  return {
    type: oneOf(r.type, { ...EFFECTS, none: true }, def.type),
    color: autoColor(r.color, def.color),
    amount: oneOf(r.amount, EFFECT_AMOUNTS, def.amount),
    speed: num(r.speed, def.speed, MIN_EFFECT_SPEED, MAX_EFFECT_SPEED),
    over: r.over === true,
  };
}

function cleanBorder(raw: unknown): Border {
  const border = obj(raw);
  const def = DEFAULT_BORDER;
  return {
    look: oneOf(border.look, BORDER_LOOKS, def.look),
    width: num(border.width, def.width, 1, 100),
    color: color(border.color, def.color),
    stops: cleanStops(border.stops, def.stops),
    glow: percent(border.glow, def.glow),
    side: oneOf(border.side, BORDER_PLACES, def.side),
    image: imageId(border.image),
    tint: color(border.tint, def.tint),
    ratio: num(border.ratio, def.ratio, 0.01, 100),
    corner: num(border.corner, def.corner, 1, 50),
    edges: oneOf(border.edges, BORDER_EDGES, def.edges),
    inset: percent(border.inset, def.inset),
    outset: num(border.outset, def.outset, 0, 100),
    visible: border.visible !== false,
  };
}

const cleanBorders = (raw: unknown): Border[] =>
  list(raw).slice(0, MAX_BORDERS).map(cleanBorder);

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
    opacity: percent(r.opacity, def.opacity),
    visible: r.visible !== false,
  };
}

const cleanShadows = (raw: unknown): Shadow[] =>
  list(raw).slice(0, MAX_SHADOWS).map(cleanShadow);

const cleanCuts = (raw: unknown): Cut[] =>
  list(raw).flatMap((item): Cut[] => {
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
    effect: cleanEffect(r.effect),
    borders: cleanBorders(r.borders),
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

const gap = (v: unknown) => (typeof v === "number" ? num(v, 0, 0, 1000) : null);

function cleanStyle(raw: unknown): Style {
  const r = obj(raw);
  const text = obj(r.text);
  const def = DEFAULT_STYLE;
  return {
    fills: cleanFills(r.fills, def.fills, true),
    effect: cleanEffect(r.effect),
    opacity: percent(r.opacity, def.opacity),
    borders: cleanBorders(r.borders),
    radius: four(r.radius, def.radius),
    cuts: cleanCuts(r.cuts),
    shadows: cleanShadows(r.shadows),
    blur: num(r.blur, def.blur, 0, 100),
    padding: four(r.padding, def.padding),
    gapX: gap(r.gapX),
    gapY: gap(r.gapY),
    text: {
      font: str(text.font, def.text.font),
      size: num(text.size, def.text.size, 10, 500),
      lineHeight: num(text.lineHeight, def.text.lineHeight, 50, 300),
      weight: num(text.weight, def.text.weight, 100, 900),
      color: autoColor(text.color, def.text.color),
      secondary: color(text.secondary, ""),
      accent: autoColor(text.accent, def.text.accent),
      align: oneOf(text.align, ALIGNS, def.text.align),
      valign: oneOf(text.valign, ALIGNS, def.text.valign),
      trim: text.trim === true,
      outline: num(text.outline, def.text.outline, 0, MAX_OUTLINE),
      outlineColor: color(text.outlineColor, def.text.outlineColor),
    },
    overflow: oneOf(r.overflow, OVERFLOWS, def.overflow),
  };
}

const PRIORITIES = { 0: 0, 1: 1, 2: 2, 3: 3 } as const;

const cleanTasks = (raw: unknown): Task[] =>
  list(raw).flatMap((item) => {
    const { id, title, priority, due, done } = obj(item);
    if (typeof title !== "string" || !title.trim()) return [];
    return {
      id: idOf(id),
      title,
      priority: PRIORITIES[priority as keyof typeof PRIORITIES] ?? 0,
      due: isDay(due) ? due : "",
      done: done === true,
    };
  });

const cleanDates = (raw: unknown): CountdownDate[] =>
  list(raw).map((item) => {
    const { id, title, day } = obj(item);
    return {
      id: idOf(id),
      title: str(title),
      day: isDay(day) ? day : "",
    };
  });

const cleanItems = (raw: unknown): ProgressItem[] =>
  list(raw).flatMap((item) => {
    const { id, title, done, total: rawTotal } = obj(item);
    if (typeof title !== "string" || !title.trim()) return [];
    const total = int(rawTotal, 0, 0, MAX_COUNT);
    return {
      id: idOf(id),
      title,
      done: int(done, 0, 0, total || MAX_COUNT),
      total,
    };
  });

const cleanCities = (raw: unknown): City[] =>
  Array.isArray(raw)
    ? raw.flatMap((item) => {
        const { id, name, zone, lat, lon } = obj(item);
        if (typeof name !== "string" || !name.trim() || !isZone(zone))
          return [];
        return {
          id: idOf(id),
          name,
          zone,
          lat: num(lat, 0, -90, 90),
          lon: num(lon, 0, -180, 180),
        };
      })
    : DEFAULT_DATA["world-clock"].cities;

const cleanHabits = (raw: unknown): Habit[] =>
  list(raw).flatMap((item) => {
    const { id, title, days } = obj(item);
    if (typeof title !== "string" || !title.trim()) return [];
    return {
      id: idOf(id),
      title,
      days: [...new Set(list(days).filter(isDay))].sort(),
    };
  });

const cleanStamina = (raw: unknown): StaminaGame[] =>
  list(raw).flatMap((item) => {
    const r = obj(item);
    const game = oneOf(r.game, GACHA, "custom");
    const def = GACHA[game];
    return {
      id: idOf(r.id),
      game,
      name: str(r.name),
      max: int(r.max, def.max, 1, MAX_STAMINA),
      minutes: num(r.minutes, def.minutes, 1, MAX_POINT_MINUTES),
      shape: oneOf(r.shape, STAMINA_SHAPES, def.shape),
      amount: int(r.amount, 0, 0, MAX_STAMINA),
      at: num(r.at, Date.now(), 0, Date.now()),
    };
  });

function cleanSongs(raw: unknown): Song[] {
  const songs = new Map<string, Song>();
  for (const item of list(raw)) {
    const { id, name, artist, length, cover, wave } = obj(item);
    // Without its id, there is no way back to the file.
    if (!isId(id) || songs.has(id)) continue;
    songs.set(id, {
      id,
      name: typeof name === "string" && name.trim() ? name : "Song",
      artist: str(artist),
      length: num(length, 1, 1, Number.MAX_SAFE_INTEGER),
      cover: imageId(cover),
      wave:
        Array.isArray(wave) && wave.length === WAVE_PARTS
          ? wave.map((n) => int(n, 0, 0, 100))
          : FLAT_WAVE,
    });
  }
  return [...songs.values()];
}

function cleanPhrases(
  raw: unknown,
  fallback: MarqueePhrase[],
): MarqueePhrase[] {
  if (!Array.isArray(raw)) return fallback;
  return raw.map((item) => {
    const r = obj(item);
    return {
      id: idOf(r.id),
      text: str(r.text),
      color: color(r.color, ""),
      outline: num(r.outline, 0, 0, MAX_OUTLINE),
      outlineColor: color(r.outlineColor, ""),
    };
  });
}

/** An unknown glyph is kept: the icon drawing it checks the name. */
const cleanIcon = ({ icon, logo, image, glyph }: Obj): IconChoice => ({
  icon: str(icon),
  logo: oneOf(logo, LOGO_NAMES, ""),
  image: imageId(image),
  glyph: str(glyph),
});

/** Always at least one. */
const cleanSites = (raw: unknown): Site[] =>
  (Array.isArray(raw) && raw.length ? raw : [{}]).map((item) => {
    const r = obj(item);
    return {
      id: idOf(r.id),
      title: str(r.title),
      url: str(r.url),
      ...cleanIcon(r),
    };
  });

function cleanPictures(raw: unknown): ImageFill[] {
  const pictures = new Map<string, ImageFill>();
  for (const item of list(raw)) {
    const picture = cleanImage(obj(item));
    if (picture.image && !pictures.has(picture.image))
      pictures.set(picture.image, picture);
  }
  return [...pictures.values()];
}

/** Only colors of a file, "#rrggbb" in lowercase as model/stickers.ts reads them, each to a color. */
const cleanColors = (raw: unknown): Record<string, string> =>
  Object.fromEntries(
    Object.entries(obj(raw)).flatMap(([from, to]) =>
      /^#[\da-f]{6}$/.test(from) && color(to, "")
        ? [[from, color(to, "")]]
        : [],
    ),
  );

/** A sticker's lock, or null. Whether its card is there is checked once every card is read, by `settle`. */
function cleanLock(raw: unknown): Lock | null {
  const r = obj(raw);
  if (!isId(r.card)) return null;
  const at = (v: unknown) =>
    [0, 0.5, 1].includes(v as number) ? (v as number) : 0;
  return {
    card: r.card,
    ax: at(r.ax),
    ay: at(r.ay),
    dx: num(r.dx, 0, -FAR_PX, FAR_PX),
    dy: num(r.dy, 0, -FAR_PX, FAR_PX),
  };
}

/** The options of each widget's fields that hold a choice. */
const CHOICES: {
  [T in CardType]?: {
    [K in keyof CardData[T]]?: Record<CardData[T][K] & string, unknown>;
  };
} = {
  clock: { face: CLOCK_FACES },
  "world-clock": { look: WORLD_CLOCK_LOOKS },
  countdown: { look: COUNTDOWN_LOOKS },
  weather: { look: WEATHER_LOOKS },
  greeting: { look: GREETING_LOOKS },
  shortcut: { look: SHORTCUT_LOOKS, color: LOGO_COLORS },
  todo: { filter: TODO_FILTERS },
  progress: { look: PROGRESS_LOOKS },
  habits: { look: HABITS_LOOKS },
  stamina: { look: STAMINA_LOOKS },
  music: { look: MUSIC_LOOKS },
  games: { look: GAMES_LOOKS },
  airing: { look: AIRING_LOOKS, fans: AIRING_FANS },
  focus: { look: FOCUS_LOOKS },
  pictures: { look: PICTURES_LOOKS, every: PICTURES_EVERY },
  "cpu-ram": { look: CPU_RAM_LOOKS },
  battery: { look: BATTERY_LOOKS },
  pet: { mood: PET_MOODS, bed: BED_LOOKS },
  marquee: { direction: MARQUEE_DIRECTIONS, slant: MARQUEE_SLANTS },
  "led-board": { direction: MARQUEE_DIRECTIONS, effect: LED_EFFECTS },
  sticker: { file: STICKER_NAMES },
};

/** The options listed in `raw`, once each and in their own order. */
const cleanKeys = <T extends string>(
  raw: unknown,
  options: Record<T, unknown>,
  fallback: T[],
): T[] =>
  Array.isArray(raw)
    ? (Object.keys(options) as T[]).filter((key) => raw.includes(key))
    : fallback;

/** The fields of each widget that need more than the right type or a known choice. */
const CLEANERS: { [T in CardType]?: (src: Obj) => Partial<CardData[T]> } = {
  "world-clock": (src) => ({ cities: cleanCities(src.cities) }),
  countdown: (src) => ({ dates: cleanDates(src.dates) }),
  shortcut: (src) => ({ sites: cleanSites(src.sites) }),
  todo: (src) => ({ tasks: cleanTasks(src.tasks) }),
  progress: (src) => ({ items: cleanItems(src.items) }),
  habits: (src) => ({ habits: cleanHabits(src.habits) }),
  stamina: (src) => ({ games: cleanStamina(src.games) }),
  music: (src) => ({ songs: cleanSongs(src.songs) }),
  airing: (src) => {
    const { countries, formats } = DEFAULT_DATA.airing;
    return {
      countries: cleanKeys(src.countries, AIRING_COUNTRIES, countries),
      formats: cleanKeys(src.formats, AIRING_FORMATS, formats),
    };
  },
  focus: (src) => {
    const { work, rest, longRest, rounds } = DEFAULT_DATA.focus;
    return {
      work: int(src.work, work, 1, MAX_MINUTES),
      rest: int(src.rest, rest, 1, MAX_MINUTES),
      longRest: int(src.longRest, longRest, 1, MAX_MINUTES),
      rounds: int(src.rounds, rounds, 1, MAX_ROUNDS),
    };
  },
  pictures: (src) => ({ images: cleanPictures(src.images) }),
  search: cleanIcon,
  marquee: (src) => {
    const { phrases, speed } = DEFAULT_DATA.marquee;
    return {
      phrases: cleanPhrases(src.phrases, phrases),
      speed: int(src.speed, speed, 1, MAX_MARQUEE_SPEED),
    };
  },
  "led-board": (src) => {
    const { phrases, speed, hold } = DEFAULT_DATA["led-board"];
    return {
      // Dots have no outline.
      phrases: cleanPhrases(src.phrases, phrases).map((p) => ({
        ...p,
        outline: 0,
        outlineColor: "",
      })),
      speed: int(src.speed, speed, 1, MAX_MARQUEE_SPEED),
      hold: int(src.hold, hold, 1, MAX_HOLD),
    };
  },
  sticker: (src) => ({
    image: imageId(src.image),
    rotate: int(src.rotate, 0, -MAX_ROTATE, MAX_ROTATE),
    colors: cleanColors(src.colors),
    lock: cleanLock(src.lock),
  }),
  pet: (src) => ({ fur: color(src.fur, ""), ears: color(src.ears, "") }),
};

/** Picks from `raw` the keys a widget has, when they have the right type. */
function cleanData(raw: unknown, type: CardType): object {
  const src = obj(raw);
  const choices: Partial<Record<string, Obj>> = CHOICES[type] ?? {};
  const data = Object.fromEntries(
    Object.entries(DEFAULT_DATA[type]).map(([key, def]) => {
      const options = choices[key];
      if (options) return [key, oneOf(src[key], options, def)];
      return [key, typeof src[key] === typeof def ? src[key] : def];
    }),
  );
  return { ...data, ...CLEANERS[type]?.(src) };
}

function cleanRect(r: Obj, type: CardType): Rect {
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
  for (const item of list(raw).slice(0, 100)) {
    const r = obj(item);
    if (!isId(r.id) || components.has(r.id)) continue;
    const name = str(r.name).trim();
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

function cleanCard(raw: unknown, components: Component[]): Card | null {
  const r = obj(raw);
  const type = r.type as CardType;
  if (typeof type !== "string" || !Object.hasOwn(DEFAULT_DATA, type))
    return null;
  const component = components.find((c) => c.id === r.component);
  const style = cleanStyle(r.style);
  const label = obj(r.label);
  // Written by toSaved.
  const own = list(r.own);
  return {
    id: idOf(r.id),
    type,
    ...cleanRect(r, type),
    component: component?.id ?? null,
    group: isId(r.group) ? r.group : null,
    style: component
      ? takeParts(
          component.style,
          style,
          PARTS.filter((p) => own.includes(p)),
        )
      : style,
    label: {
      on: label.on === true || !!(str(label.title) || str(label.tag)),
      look: oneOf(label.look, LABEL_LOOKS, "tab"),
      title: str(label.title),
      tag: str(label.tag),
    },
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
        : c.type === "search" || c.type === "sticker"
          ? [c.data.image]
          : [],
    ),
  ].filter(Boolean);
};

/** The pictures of frames around cards and the window, which have to be drawn together with what they go around. `radius`: null for the window, which has none. */
export const shownFrames = (
  doc: Doc,
): { border: Border; radius: Four | null }[] =>
  [
    { borders: doc.frame.borders, radius: null },
    ...doc.cards.map((c) => c.style),
  ].flatMap(({ borders, radius }) =>
    borders
      .filter((b) => b.look === "image" && b.visible && b.image)
      .map((border) => ({ border, radius })),
  );

/** Ids of the images that show in these fills. */
export const shownImageIds = (fills: Fill[]): string[] =>
  fills.flatMap((f) =>
    f.type === "image" && f.visible && f.image ? [f.image] : [],
  );

/** Ids of every image and sound file in use. */
export const imageIds = (doc: Doc): string[] => [
  ...lookImageIds(doc),
  ...doc.cards.flatMap((c) =>
    c.type === "pictures"
      ? c.data.images.map((p) => p.image)
      : c.type === "music"
        ? c.data.songs.flatMap((s) => (s.cover ? [s.id, s.cover] : [s.id]))
        : [],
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

/** Builds a valid Doc from any data. Returns null if it isn't a layout of this version. */
export function parseDoc(raw: unknown): Doc | null {
  const r = obj(raw);
  if (r.version !== 5 || !Array.isArray(r.cards)) return null;
  const components = cleanComponents(r.components);
  const seen = new Set<string>();
  const cards: Card[] = [];
  for (const item of r.cards.slice(0, 500)) {
    const card = cleanCard(item, components);
    if (!card) continue;
    // A page has one at most.
    if (card.type === "pet" && cards.some((c) => c.type === "pet")) continue;
    if (seen.has(card.id)) card.id = newId();
    seen.add(card.id);
    cards.push(card);
  }
  return {
    version: 5,
    frame: cleanFrame(r.frame),
    palette: cleanPalette(r.palette),
    components,
    cards: settle(cards),
  };
}
