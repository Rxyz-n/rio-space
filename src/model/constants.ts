import type {
  AiringCountry,
  AiringFans,
  AiringFormat,
  AiringLook,
  Align,
  BatteryLook,
  BedLook,
  Bevel,
  Border,
  BorderEdges,
  BorderLook,
  BorderSide,
  CardData,
  CardType,
  CastShadow,
  ClockFace,
  Component,
  Corner,
  CountdownLook,
  CpuRamLook,
  CpuRamRow,
  Cut,
  Effect,
  EffectAmount,
  EffectType,
  Fill,
  FocusLook,
  Frame,
  GamesLook,
  Gradient,
  GreetingLook,
  HabitsLook,
  IconChoice,
  ImageFill,
  ImageFit,
  Label,
  LabelLook,
  LedEffect,
  LogoColor,
  MarqueeDirection,
  MarqueePhrase,
  MarqueeSlant,
  MusicLook,
  Overflow,
  Palette,
  PatternKind,
  PetMood,
  PicturesEvery,
  PicturesLook,
  ProgressLook,
  Rect,
  Shadow,
  ShortcutLook,
  Site,
  StaminaLook,
  StaminaShape,
  Style,
  TodoFilter,
  WeatherLook,
  WorldClockLook,
} from "./types";

/** Smallest side of a card, in px. */
export const MIN_PX = 24;
/** Limits for a card, in px: how far it can be from the frame's corner, and its largest side. */
export const FAR_PX = 20000;
/** Most fills a frame or a card can have. */
export const MAX_FILLS = 5;
/** Most borders a frame or a card can have. */
export const MAX_BORDERS = 5;
/** Most shadows a card can have. */
export const MAX_SHADOWS = 5;
/** Most colors a gradient can have. */
export const MAX_STOPS = 5;

/** Longest component or page name. */
export const MAX_NAME = 30;

export type WidgetType = Exclude<CardType, "empty">;
export const WIDGET_NAMES: Record<WidgetType, string> = {
  clock: "Clock",
  "world-clock": "World clock",
  calendar: "Calendar",
  countdown: "Countdown",
  weather: "Weather",
  greeting: "Greeting",
  shortcut: "Shortcut",
  note: "Note",
  todo: "To-do",
  progress: "Progress",
  habits: "Habits",
  stamina: "Stamina recovery",
  music: "Music player",
  games: "Free games",
  airing: "Airing",
  focus: "Focus timer",
  pictures: "Pictures",
  "cpu-ram": "CPU & RAM",
  battery: "Battery",
  search: "Search",
  marquee: "Marquee",
  "led-board": "LED board",
  sticker: "Sticker",
  pet: "Pixel pet",
  group: "Group",
};
/** Every widget, under the title it is listed by. */
export const WIDGET_GROUPS: Record<string, WidgetType[]> = {
  "Time & weather": [
    "clock",
    "world-clock",
    "calendar",
    "countdown",
    "weather",
  ],
  "Plan & focus": ["todo", "note", "habits", "focus"],
  "Games & media": ["progress", "airing", "music", "stamina", "games"],
  "Web & computer": ["search", "shortcut", "cpu-ram", "battery"],
  Decoration: ["pictures", "greeting", "marquee", "led-board"],
  // Unlike other cards: a Group holds cards, a sticker has no box, a pet leaves its card. A card keeps one of these for good: no other widget takes its place, nor the other way round.
  Special: ["group", "sticker", "pet"],
};
export const CARD_NAMES: Record<CardType, string> = {
  empty: "Card",
  ...WIDGET_NAMES,
};

export const IMAGE_FITS: Record<ImageFit, string> = {
  fill: "Fill",
  fit: "Fit",
  tile: "Tile",
};
export const PATTERNS: Record<PatternKind, string> = {
  dots: "Dots",
  lines: "Lines",
  scan: "Scanlines",
  grain: "Grain",
  grid: "Grid",
  halftone: "Halftone",
  speed: "Speed lines",
};
/** Without "none", which the section shows as no effect. */
export const EFFECTS: Record<Exclude<EffectType, "none">, string> = {
  sakura: "Sakura",
  leaves: "Leaves",
  snow: "Snow",
  rain: "Rain",
  stars: "Stars",
  fireflies: "Fireflies",
  hearts: "Hearts",
  bubbles: "Bubbles",
  embers: "Embers",
  waves: "Waves",
  hex: "Hex",
  circuit: "Circuit",
};
/** Each effect's own color, from which the color picker starts while it is Auto. As in effects.css. */
export const EFFECT_COLORS: Record<Exclude<EffectType, "none">, string> = {
  sakura: "#ee9db5",
  leaves: "#e07b2e",
  snow: "#eaf1f8",
  rain: "#a9cdf0",
  stars: "#f4edd8",
  fireflies: "#f8e99a",
  hearts: "#f0739a",
  bubbles: "#d6f0f4",
  embers: "#ffbf73",
  waves: "#4c9dff",
  hex: "#63e3ff",
  circuit: "#63e3ff",
};
export const EFFECT_AMOUNTS: Record<EffectAmount, string> = {
  few: "Few",
  some: "Some",
  many: "Many",
};
export const DEFAULT_EFFECT: Effect = {
  type: "none",
  color: "",
  amount: "some",
  speed: 100,
  over: false,
};
/** Slowest and fastest an effect runs, percent. */
export const MIN_EFFECT_SPEED = 25;
export const MAX_EFFECT_SPEED = 400;
/** Smallest and largest image or pattern scale, percent. */
export const MIN_SCALE = 10;
export const MAX_SCALE = 400;
export const GRADIENT_SHAPES: Record<Gradient["shape"], string> = {
  linear: "Linear",
  radial: "Radial",
};
export const OVERFLOWS: Record<Overflow, string> = {
  clip: "Clip content",
  auto: "Scroll content",
};

/** Font of a digital display, bundled with the app: see @font-face in styles/fonts.css. */
export const LED_FONT = "DSEG7 Modern";

export const BORDER_LOOKS: Record<BorderLook, string> = {
  solid: "Solid",
  rgb: "RGB",
  image: "Image",
};

export const BORDER_EDGES: Record<BorderEdges, string> = {
  stretch: "Stretch",
  repeat: "Repeat",
};

export const BORDER_SIDES: Record<BorderSide, string> = {
  top: "Top",
  right: "Right",
  bottom: "Bottom",
  left: "Left",
};

/** Where a "solid" or "rgb" border goes. */
export const BORDER_PLACES: Record<Border["side"], string> = {
  all: "All",
  ...BORDER_SIDES,
};

/** In the order of `Four`. */
export const CORNERS: Record<Corner, string> = {
  topLeft: "Top left",
  topRight: "Top right",
  bottomRight: "Bottom right",
  bottomLeft: "Bottom left",
};
export const CUT_TYPES: Record<Cut["type"], string> = {
  corner: "Corner",
  notch: "Notch",
  recess: "Recess",
};

export const CLOCK_FACES: Record<ClockFace, string> = {
  text: "Text",
  led: "Digital",
  analog: "Analog",
};

export const GREETING_LOOKS: Record<GreetingLook, string> = {
  text: "Text",
  scene: "Scene",
};

export const LOGO_COLORS: Record<LogoColor, string> = {
  tiles: "Tiles",
  mono: "One color",
};

export const SHORTCUT_LOOKS: Record<ShortcutLook, string> = {
  grid: "Grid",
  list: "List",
};

export const COUNTDOWN_LOOKS: Record<CountdownLook, string> = {
  number: "Number",
  timer: "Timer",
  list: "List",
};

export const WEATHER_LOOKS: Record<WeatherLook, string> = {
  forecast: "Forecast",
  scene: "Scene",
};

export const TODO_FILTERS: Record<TodoFilter, string> = {
  all: "All",
  open: "To do",
  today: "Today",
  done: "Done",
};

export const PROGRESS_LOOKS: Record<ProgressLook, string> = {
  episodes: "Blocks",
  next: "Up next",
};

export const WORLD_CLOCK_LOOKS: Record<WorldClockLook, string> = {
  daylight: "Daylight",
  map: "Map",
  dials: "Dials",
};

export const HABITS_LOOKS: Record<HabitsLook, string> = {
  chain: "Chain",
  garden: "Garden",
  grid: "Grid",
};

export const STAMINA_LOOKS: Record<StaminaLook, string> = {
  single: "One game",
  list: "List",
};

export const STAMINA_SHAPES: Record<StaminaShape, string> = {
  crystal: "Crystal",
  star: "Star",
  hexagon: "Hexagon",
  drop: "Drop",
  rhombus: "Rhombus",
  prism: "Prism",
  round: "Round",
  blossom: "Blossom",
};

export const MUSIC_LOOKS: Record<MusicLook, string> = {
  record: "Record",
  spectrum: "Spectrum",
};

export const AIRING_LOOKS: Record<AiringLook, string> = {
  covers: "Covers",
  week: "Week",
  next: "Next up",
};

export const AIRING_COUNTRIES: Record<AiringCountry, string> = {
  JP: "Japan",
  CN: "China",
  KR: "Korea",
  other: "Other",
};
export const AIRING_FORMATS: Record<AiringFormat, string> = {
  tv: "TV",
  short: "Shorts",
  web: "Web",
  other: "Other",
};
export const AIRING_FANS: Record<AiringFans, string> = {
  any: "Any",
  "1k": "1,000+",
  "5k": "5,000+",
  "20k": "20,000+",
};
export const AIRING_FANS_MIN: Record<AiringFans, number> = {
  any: 0,
  "1k": 1_000,
  "5k": 5_000,
  "20k": 20_000,
};

export const GAMES_LOOKS: Record<GamesLook, string> = {
  list: "List",
  covers: "Covers",
  spotlight: "Spotlight",
};

export const PET_MOODS: Record<PetMood, string> = {
  lazy: "Lazy",
  normal: "Normal",
  playful: "Playful",
};
export const BED_LOOKS: Record<BedLook, string> = {
  basket: "Basket",
  box: "Cardboard box",
  cushion: "Cushion",
};
/** The colors of a cat that has not been given others: the same on every page. */
export const PET_FUR = "#fff7f9";
export const PET_EARS = "#e2457e";

export const FOCUS_LOOKS: Record<FocusLook, string> = {
  digits: "Digits",
  minutes: "Minutes",
  water: "Water",
};

export const CPU_RAM_LOOKS: Record<CpuRamLook, string> = {
  graph: "Graph",
  cores: "Cores",
  led: "LED",
};

export const BATTERY_LOOKS: Record<BatteryLook, string> = {
  cell: "Cell",
  led: "LED",
  hp: "HP",
  inside: "Inside",
};

export const MARQUEE_SLANTS: Record<MarqueeSlant, string> = {
  flat: "Flat",
  up: "Slant up",
  down: "Slant down",
};

export const MARQUEE_DIRECTIONS: Record<MarqueeDirection, string> = {
  left: "Run left",
  right: "Run right",
};

export const LED_EFFECTS: Record<LedEffect, string> = {
  scroll: "Scroll",
  dissolve: "Dissolve",
  open: "Curtain",
};
/** Longest an LED board holds a phrase, in seconds. */
export const MAX_HOLD = 60;

/** A marquee's font size in px and its line height as a share of it, at a text size and line height of 100%. Its words don't grow with the card, whose height sets the slant. */
export const MARQUEE_FONT = 20;
export const MARQUEE_LINE = 1.2;
/** Fastest a marquee's words run, in px a second. */
export const MAX_MARQUEE_SPEED = 600;
/** Thickest outline of letters, in px. */
export const MAX_OUTLINE = 20;
/** Farthest a sticker turns either way, in degrees. */
export const MAX_ROTATE = 180;

export const PICTURES_LOOKS: Record<PicturesLook, string> = {
  full: "Full",
  grid: "Grid",
  panels: "Panels",
  accordion: "Accordion",
};

export const PICTURES_EVERY: Record<PicturesEvery, string> = {
  tab: "Change every new tab",
  hour: "Change every hour",
  day: "Change every day",
};

export const ROW_NAMES: Record<CpuRamRow, string> = {
  cpu: "CPU",
  ram: "RAM",
};

/** Shown in an empty search box when the user hasn't set their own text. */
export const SEARCH_PLACEHOLDER = "What are you looking for?";

export const NO_ICON: IconChoice = { icon: "", logo: "", image: "", glyph: "" };

export const newSite = (id: string): Site => ({
  id,
  title: "",
  url: "",
  ...NO_ICON,
});

export const newPhrase = (id: string, text = ""): MarqueePhrase => ({
  id,
  text,
  color: "",
  outline: 0,
  outlineColor: "",
});

/** The phrases a marquee or an LED board shows: those with words, or else a hint to write some. */
export function shownPhrases(phrases: MarqueePhrase[]) {
  const written = phrases.filter((p) => p.text.trim());
  return written.length
    ? written
    : [newPhrase("hint", "Write your words in Content")];
}

export const DEFAULT_DATA: CardData = {
  empty: {},
  clock: {
    face: "text",
    showDate: true,
    seconds: false,
    hour12: false,
  },
  // Examples to start from.
  "world-clock": {
    look: "daylight",
    cities: [
      ["Hanoi", "Asia/Ho_Chi_Minh", 21.02, 105.84] as const,
      ["Tokyo", "Asia/Tokyo", 35.69, 139.69] as const,
      ["London", "Europe/London", 51.51, -0.13] as const,
      ["New York", "America/New_York", 40.71, -74.01] as const,
    ].map(([name, zone, lat, lon]) => ({
      id: zone.replace("/", "-"),
      name,
      zone,
      lat,
      lon,
    })),
    showTitle: true,
  },
  calendar: {},
  // An example to start from: the next New Year.
  countdown: {
    look: "number",
    dates: [
      {
        id: "new-year",
        title: "New Year",
        day: `${new Date().getFullYear() + 1}-01-01`,
      },
    ],
  },
  weather: {
    look: "forecast",
    city: "",
  },
  greeting: { look: "scene", name: "" },
  shortcut: {
    look: "grid",
    color: "tiles",
    showTitle: true,
    sites: [newSite("site")],
  },
  note: { html: "" },
  todo: { tasks: [], filter: "all", showTitle: true },
  progress: { look: "episodes", items: [], current: "", showTitle: true },
  habits: { look: "chain", habits: [], current: "", showTitle: true },
  stamina: { look: "single", games: [], showTitle: true },
  music: { look: "record", songs: [], resume: true, background: true },
  games: { look: "list", showTitle: true },
  airing: {
    look: "covers",
    showTitle: true,
    countries: ["JP", "CN", "KR", "other"],
    formats: ["tv", "short", "web", "other"],
    fans: "any",
  },
  focus: { look: "digits", work: 25, rest: 5, longRest: 15, rounds: 4 },
  pictures: { look: "full", images: [], every: "tab", shuffle: false },
  "cpu-ram": {
    look: "graph",
  },
  battery: { look: "cell" },
  search: {
    ...NO_ICON,
    placeholder: "",
  },
  marquee: {
    phrases: [
      newPhrase("focus", "Focus mode"),
      newPhrase("disturb", "Do not disturb"),
      newPhrase("one", "One thing at a time"),
    ],
    separator: "／",
    speed: 60,
    direction: "left",
    slant: "flat",
  },
  "led-board": {
    phrases: [
      newPhrase("level-up", "LEVEL UP"),
      newPhrase("gg", "GG"),
      newPhrase("stay-cute", "STAY CUTE"),
      newPhrase("daikichi", "大吉"),
    ],
    separator: "✦",
    speed: 50,
    direction: "left",
    effect: "scroll",
    hold: 2,
  },
  sticker: {
    file: "ribbon-bow",
    image: "",
    rotate: 0,
    colors: {},
    lock: null,
  },
  pet: { fur: "", ears: "", mood: "normal", bed: "basket" },
  group: {},
};

/** Size of a new card, in px. Two cards and the default gap are as wide as the widest ones. */
export const DEFAULT_SIZE: Record<CardType, Pick<Rect, "w" | "h">> = {
  empty: { w: 240, h: 252 },
  clock: { w: 492, h: 252 },
  "world-clock": { w: 366, h: 252 },
  calendar: { w: 240, h: 252 },
  countdown: { w: 240, h: 156 },
  weather: { w: 240, h: 252 },
  greeting: { w: 492, h: 120 },
  shortcut: { w: 240, h: 252 },
  note: { w: 366, h: 252 },
  todo: { w: 240, h: 252 },
  progress: { w: 240, h: 252 },
  habits: { w: 240, h: 252 },
  stamina: { w: 240, h: 252 },
  music: { w: 366, h: 252 },
  games: { w: 240, h: 252 },
  airing: { w: 366, h: 252 },
  focus: { w: 240, h: 252 },
  pictures: { w: 240, h: 252 },
  "cpu-ram": { w: 240, h: 156 },
  battery: { w: 240, h: 156 },
  search: { w: 492, h: 54 },
  marquee: { w: 492, h: 54 },
  "led-board": { w: 492, h: 120 },
  // As wide for its height as the ribbon bow.
  sticker: { w: 160, h: 120 },
  pet: { w: 240, h: 120 },
  group: { w: 492, h: 252 },
};

/** Near black and near white: the defaults never use the pure ones. */
export const DARK = "#111215";
export const LIGHT = "#eceef2";

export const solid = (color: string, opacity = 100): Fill => ({
  type: "color",
  color,
  opacity,
  visible: true,
});

/** From one color to another. */
const gradient = (angle: number, from: string, to: string): Fill => ({
  type: "gradient",
  shape: "linear",
  angle,
  stops: [
    { color: from, opacity: 100, at: 0 },
    { color: to, opacity: 100, at: 100 },
  ],
  opacity: 100,
  visible: true,
});

const pattern = (
  kind: PatternKind,
  color: string,
  opacity: number,
  scale = 100,
): Fill => ({
  type: "pattern",
  pattern: kind,
  color,
  scale,
  opacity,
  visible: true,
});

/** A picture as it is added to a card. Less is cut off at the top than at the bottom: faces are mostly in the upper half. */
export const newPicture = (image: string): ImageFill => ({
  type: "image",
  image,
  fit: "fill",
  x: 50,
  y: 25,
  blur: 0,
  scale: 100,
  contrast: 100,
  opacity: 100,
  visible: true,
});

export const SHADOW_TYPES: Record<Shadow["type"], string> = {
  drop: "Drop",
  inner: "Inner",
  bevel: "Bevel",
};

export const LABEL_LOOKS: Record<LabelLook, string> = {
  tab: "Tab",
  bar: "Bar",
  line: "Line",
  folder: "Folder",
  pixel: "Pixel",
  window: "Window",
  center: "Center",
  slash: "Slash",
  frame: "Frame",
  crest: "Crest",
  step: "Step",
  circuit: "Circuit",
  gauge: "Gauge",
  hazard: "Hazard",
};

/** What a label starts with when it is added; cards have none until then. */
export const DEFAULT_LABEL: Label = {
  on: true,
  look: "tab",
  title: "✿ QUEST LOG",
  tag: "DAILY",
};
export const NO_LABEL: Label = {
  on: false,
  look: "tab",
  title: "",
  tag: "",
};

/** A new shadow. */
export const DEFAULT_SHADOW: CastShadow = {
  type: "drop",
  x: 0,
  y: 8,
  blur: 24,
  color: DARK,
  opacity: 40,
  visible: true,
};

/** As drawn on the cut cards: the diagonal edges get #d8dadf, between the two. */
export const DEFAULT_BEVEL: Bevel = {
  type: "bevel",
  size: 9,
  light: "#fafbfc",
  dark: "#b6b9c1",
  visible: true,
};

/** A new border. */
export const DEFAULT_BORDER: Border = {
  look: "solid",
  width: 1,
  color: LIGHT,
  stops: [
    { color: "#ff2b2b", opacity: 100, at: 0 },
    { color: "#ffd21f", opacity: 100, at: 25 },
    { color: "#22e06a", opacity: 100, at: 50 },
    { color: "#2a8cff", opacity: 100, at: 75 },
    { color: "#f03bd0", opacity: 100, at: 100 },
  ],
  glow: 65,
  side: "all",
  image: "",
  tint: "",
  ratio: 1,
  corner: 30,
  edges: "stretch",
  inset: 100,
  outset: 0,
  visible: true,
};

/** The app's own blue, which the editing UI uses too. */
const BLUE = "#4c9dff";

/** In the order the palette lists them. */
export const PALETTE_NAMES: Record<keyof Palette, string> = {
  text: "Text",
  secondary: "Secondary text",
  accent: "Accent",
  card: "Card",
  alert: "Alert",
  warning: "Warning",
  positive: "Positive",
};

/** Text and Card are those new cards had before there was a palette. Alert, Warning and Positive are a little soft, close to how they used to be mixed into light text. */
export const DEFAULT_PALETTE: Palette = {
  text: LIGHT,
  secondary: "",
  accent: BLUE,
  card: "#24262d",
  alert: "#ff5a52",
  warning: "#ff9f2e",
  positive: "#3ccb6f",
};

export const DEFAULT_FRAME: Frame = {
  padding: [12, 12, 12, 12],
  gapX: 12,
  gapY: 12,
  fills: [solid(DARK)],
  effect: DEFAULT_EFFECT,
  borders: [],
  overflow: "auto",
};

export const DEFAULT_STYLE: Style = {
  fills: [solid("#13719e")],
  effect: DEFAULT_EFFECT,
  opacity: 100,
  borders: [],
  radius: [0, 0, 0, 0],
  cuts: [],
  shadows: [],
  blur: 0,
  padding: [12, 12, 12, 12],
  gapX: null,
  gapY: null,
  text: {
    font: "Segoe UI",
    size: 100,
    lineHeight: 100,
    weight: 400,
    color: LIGHT,
    secondary: "",
    accent: BLUE,
    align: "start",
    valign: "end",
    trim: false,
    outline: 0,
    outlineColor: DARK,
  },
  overflow: "clip",
};

/** The tall cut card, lit from the top left: a rim, a light shadow up and left, a dark one down and right, and a dark line, thicker on the far sides. */
const ARMOR: Style = {
  ...DEFAULT_STYLE,
  fills: [
    {
      type: "gradient",
      shape: "linear",
      angle: 160,
      stops: [
        { color: "#eceef1", opacity: 100, at: 0 },
        { color: "#e1e3e7", opacity: 100, at: 100 },
      ],
      opacity: 100,
      visible: true,
    },
  ],
  borders: [
    { ...DEFAULT_BORDER, width: 1.25, color: "#30333c" },
    { ...DEFAULT_BORDER, width: 2, color: "#30333c", side: "bottom" },
    { ...DEFAULT_BORDER, width: 2, color: "#30333c", side: "right" },
  ],
  // 0 keeps the cut corners sharp.
  radius: [0, 5, 5, 0],
  cuts: [
    { type: "corner", corner: "topLeft", size: 24 },
    { type: "corner", corner: "bottomLeft", size: 24 },
    { type: "recess", side: "left", from: 30, to: 70, depth: 5 },
    { type: "notch", side: "bottom", at: 50, width: 52, depth: 6 },
  ],
  shadows: [
    {
      ...DEFAULT_SHADOW,
      x: -6,
      y: -6,
      blur: 10,
      color: "#fafbfc",
      opacity: 90,
    },
    {
      ...DEFAULT_SHADOW,
      x: 6,
      y: 6,
      blur: 10,
      color: "#1f2129",
      opacity: 45,
    },
    DEFAULT_BEVEL,
  ],
  // The rim, then room.
  padding: [24, 24, 24, 24],
  // Blue is too light on it.
  text: { ...DEFAULT_STYLE.text, color: DARK, accent: DARK },
};

/** Built-in components, in every layout: they can be changed but not deleted. Text on every one reaches a contrast of 4.5:1. */
export const BUILT_IN: Component[] = [
  {
    id: "led-bar",
    name: "LED bar",
    style: {
      ...DEFAULT_STYLE,
      fills: [solid(DARK)],
      borders: [
        { ...DEFAULT_BORDER, look: "rgb", side: "bottom", width: 4, glow: 0 },
      ],
      radius: [10, 10, 10, 10],
      padding: [16, 16, 16, 16],
    },
  },
  {
    id: "rgb-edge",
    name: "RGB edge",
    style: {
      ...DEFAULT_STYLE,
      fills: [solid(DARK)],
      borders: [{ ...DEFAULT_BORDER, look: "rgb", width: 2 }],
      radius: [12, 12, 12, 12],
      padding: [16, 16, 16, 16],
    },
  },
  {
    id: "jelly-glass",
    name: "Jelly glass",
    style: {
      ...DEFAULT_STYLE,
      // Opaque enough for dark text over a dark wallpaper.
      fills: [solid("#e3ebf2", 72)],
      // The picture draws the rim of the glass. Its curve has the radius below at this width; the content only moves in past the rim.
      borders: [
        {
          ...DEFAULT_BORDER,
          look: "image",
          width: 48,
          image: "jelly-glass",
          corner: 33,
          inset: 10,
        },
      ],
      radius: [40, 40, 40, 40],
      shadows: [
        {
          type: "drop",
          x: 5,
          y: 8,
          blur: 16,
          color: "#5a6f84",
          opacity: 45,
          visible: true,
        },
      ],
      blur: 6,
      padding: [16, 20, 16, 20],
      // Blue is too light on it.
      text: { ...DEFAULT_STYLE.text, color: DARK, accent: DARK },
    },
  },
  {
    id: "armor-plate",
    name: "Armor plate",
    style: ARMOR,
  },
  {
    id: "hud-panel",
    name: "HUD panel",
    // A panel of a game's screen: two cut corners, lines across like an old screen, and light brackets in the other two corners.
    style: {
      ...DEFAULT_STYLE,
      fills: [
        solid("#26112f", 92),
        {
          type: "pattern",
          pattern: "scan",
          color: LIGHT,
          scale: 100,
          opacity: 5,
          visible: true,
        },
      ],
      borders: [
        { ...DEFAULT_BORDER, width: 2, color: "#ff7faf" },
        // At this width a unit of the picture is 1 px, so its brackets fit the cuts below.
        {
          ...DEFAULT_BORDER,
          look: "image",
          width: 45,
          image: "hud",
          corner: 15,
          inset: 0,
        },
      ],
      cuts: [
        { type: "corner", corner: "topLeft", size: 22 },
        { type: "corner", corner: "bottomRight", size: 22 },
      ],
      shadows: [
        { ...DEFAULT_SHADOW, y: 6, blur: 14, color: "#3a1030", opacity: 50 },
      ],
      padding: [20, 20, 20, 20],
      text: {
        ...DEFAULT_STYLE.text,
        font: "Chakra Petch",
        weight: 600,
        color: "#ffe9f3",
        accent: "#ff7faf",
      },
    },
  },
  {
    id: "led-sign",
    name: "LED sign",
    // A dark screen in a thick frame, with a thin bright line around it, hanging from two straps.
    style: {
      ...DEFAULT_STYLE,
      fills: [solid("#1c0a24")],
      borders: [
        // At this width a unit of the picture is 1 px. The straps end behind the frame.
        {
          ...DEFAULT_BORDER,
          look: "image",
          width: 60,
          image: "straps",
          corner: 20,
          inset: 0,
          outset: 22,
        },
        { ...DEFAULT_BORDER, width: 10, color: "#4a2340" },
        { ...DEFAULT_BORDER, width: 2, color: "#ff7faf" },
      ],
      radius: [10, 10, 10, 10],
      shadows: [
        { ...DEFAULT_SHADOW, y: 6, blur: 14, color: "#3a1030", opacity: 50 },
      ],
      padding: [6, 6, 6, 6],
      text: {
        ...DEFAULT_STYLE.text,
        font: "Chakra Petch",
        weight: 600,
        color: "#ffe9f3",
        accent: "#ff7faf",
      },
    },
  },
  {
    id: "armor-plate-wide",
    name: "Armor plate wide",
    style: {
      ...ARMOR,
      radius: [5, 0, 5, 0],
      cuts: [
        { type: "corner", corner: "topRight", size: 24 },
        { type: "corner", corner: "bottomLeft", size: 24 },
        { type: "notch", side: "top", at: 62, width: 128, depth: 6 },
        { type: "notch", side: "bottom", at: 24, width: 52, depth: 6 },
      ],
    },
  },
  {
    id: "armor-plate-square",
    name: "Armor plate square",
    style: {
      ...ARMOR,
      radius: [5, 5, 5, 0],
      cuts: [
        { type: "corner", corner: "bottomLeft", size: 24 },
        { type: "notch", side: "top", at: 50, width: 60, depth: 6 },
      ],
    },
  },
  {
    id: "carbon-shell",
    name: "Carbon shell",
    // A dark cut shell with fine slanted lines, and an orange line down its left side.
    style: {
      ...DEFAULT_STYLE,
      fills: [
        gradient(160, "#30343b", "#1b1d22"),
        pattern("lines", "#0c0d10", 45, 150),
      ],
      borders: [
        { ...DEFAULT_BORDER, width: 1.5, color: "#0c0d10" },
        { ...DEFAULT_BORDER, width: 4, color: "#ff7a1a", side: "left" },
      ],
      radius: [5, 0, 5, 0],
      cuts: [
        { type: "corner", corner: "topRight", size: 32 },
        { type: "corner", corner: "bottomLeft", size: 32 },
        { type: "recess", side: "right", from: 46, to: 82, depth: 6 },
        { type: "notch", side: "top", at: 30, width: 84, depth: 6 },
      ],
      shadows: [
        { ...DEFAULT_SHADOW, x: 6, y: 8, blur: 14, opacity: 55 },
        { ...DEFAULT_BEVEL, size: 7, light: "#5b616c", dark: "#121317" },
      ],
      padding: [24, 24, 24, 28],
      text: {
        ...DEFAULT_STYLE.text,
        font: "Chakra Petch",
        weight: 600,
        accent: "#ff8a33",
      },
    },
  },
  {
    id: "loot-card",
    name: "Loot card",
    // A rare find in a game: gold that glows up from the bottom, with embers.
    style: {
      ...DEFAULT_STYLE,
      fills: [
        {
          type: "gradient",
          shape: "linear",
          angle: 180,
          stops: [
            { color: "#1c1a17", opacity: 100, at: 0 },
            { color: "#2a2118", opacity: 100, at: 48 },
            { color: "#6b4514", opacity: 100, at: 100 },
          ],
          opacity: 100,
          visible: true,
        },
        pattern("grain", "#f3c567", 12),
      ],
      effect: { ...DEFAULT_EFFECT, type: "embers", amount: "few", speed: 60 },
      borders: [
        { ...DEFAULT_BORDER, width: 5, color: "#1c1a17" },
        { ...DEFAULT_BORDER, width: 2, color: "#e0ab48" },
        { ...DEFAULT_BORDER, width: 8, color: "#f3c567", side: "bottom" },
      ],
      cuts: [
        { type: "corner", corner: "topLeft", size: 16 },
        { type: "corner", corner: "topRight", size: 16 },
        { type: "corner", corner: "bottomRight", size: 16 },
        { type: "corner", corner: "bottomLeft", size: 16 },
      ],
      shadows: [
        { ...DEFAULT_SHADOW, y: 0, blur: 22, color: "#e0962a", opacity: 45 },
      ],
      padding: [24, 22, 28, 22],
      text: {
        ...DEFAULT_STYLE.text,
        font: "Chakra Petch",
        weight: 600,
        color: "#fbf1dc",
        accent: "#f3c567",
      },
    },
  },
  {
    id: "comic-panel",
    name: "Comic panel",
    style: {
      ...DEFAULT_STYLE,
      fills: [
        solid(LIGHT),
        pattern("speed", DARK, 100),
        pattern("halftone", DARK, 100),
      ],
      borders: [{ ...DEFAULT_BORDER, width: 3, color: DARK }],
      shadows: [{ ...DEFAULT_SHADOW, x: 6, y: 6, blur: 0, opacity: 100 }],
      padding: [20, 20, 20, 20],
      text: {
        ...DEFAULT_STYLE.text,
        weight: 700,
        color: DARK,
        accent: "#c8141f",
        align: "center",
        valign: "center",
        // Keeps the letters apart from the drawing.
        outline: 3,
        outlineColor: LIGHT,
      },
    },
  },
  {
    id: "petal-paper",
    name: "Petal paper",
    style: {
      ...DEFAULT_STYLE,
      fills: [gradient(180, "#fff7f9", "#ffe9f0")],
      effect: {
        ...DEFAULT_EFFECT,
        type: "sakura",
        color: "#e88aa8",
        speed: 60,
      },
      borders: [
        { ...DEFAULT_BORDER, width: 2, color: "#e4b1c5", side: "bottom" },
        { ...DEFAULT_BORDER, width: 2, color: "#e4b1c5", side: "right" },
        { ...DEFAULT_BORDER, color: "#efc9d6" },
      ],
      radius: [18, 18, 18, 18],
      shadows: [{ ...DEFAULT_SHADOW, y: 10, color: "#b05078", opacity: 28 }],
      padding: [18, 20, 18, 20],
      text: { ...DEFAULT_STYLE.text, color: "#4a2b45", accent: "#c42e65" },
    },
  },
  {
    id: "cockpit",
    name: "Cockpit",
    // The screen of a mecha's pilot.
    style: {
      ...DEFAULT_STYLE,
      fills: [solid("#0d1210"), pattern("scan", "#ff9a2e", 6)],
      effect: { ...DEFAULT_EFFECT, type: "hex", color: "#ff8a1f", speed: 60 },
      borders: [
        { ...DEFAULT_BORDER, width: 2, color: "#ff8a1f" },
        { ...DEFAULT_BORDER, width: 6, color: "#ff8a1f", side: "top" },
      ],
      cuts: [
        { type: "notch", side: "top", at: 50, width: 150, depth: 14 },
        { type: "corner", corner: "bottomLeft", size: 26 },
        { type: "corner", corner: "bottomRight", size: 26 },
      ],
      shadows: [
        { ...DEFAULT_SHADOW, y: 0, blur: 20, color: "#ff7a1a", opacity: 30 },
      ],
      padding: [28, 22, 22, 22],
      text: {
        ...DEFAULT_STYLE.text,
        font: "Chakra Petch",
        weight: 600,
        color: "#ffe3c2",
        accent: "#ff9a2e",
      },
    },
  },
  {
    id: "paper-stack",
    name: "Paper stack",
    // The sheets below are shadows that aren't blurred.
    style: {
      ...DEFAULT_STYLE,
      fills: [gradient(180, "#fbfbf9", "#f3f3f0")],
      borders: [{ ...DEFAULT_BORDER, color: "#cfd1d4" }],
      radius: [6, 6, 6, 6],
      shadows: [
        { ...DEFAULT_SHADOW, y: 18, blur: 22, opacity: 32 },
        {
          ...DEFAULT_SHADOW,
          x: 8,
          blur: 0,
          color: "#c3c6ca",
          opacity: 100,
        },
        {
          ...DEFAULT_SHADOW,
          x: 4,
          y: 4,
          blur: 0,
          color: "#dfe1e3",
          opacity: 100,
        },
      ],
      padding: [20, 20, 20, 20],
      text: { ...DEFAULT_STYLE.text, color: "#1f2a30", accent: "#0b6b63" },
    },
  },
  {
    id: "blueprint",
    name: "Blueprint",
    style: {
      ...DEFAULT_STYLE,
      fills: [
        solid("#1b4a86"),
        pattern("grid", "#d8e8fb", 9),
        pattern("grid", "#d8e8fb", 14, 400),
      ],
      // A margin without squares.
      borders: [
        { ...DEFAULT_BORDER, width: 6, color: "#1b4a86" },
        { ...DEFAULT_BORDER, width: 2, color: "#d8e8fb" },
      ],
      radius: [2, 2, 2, 2],
      shadows: [
        { ...DEFAULT_SHADOW, y: 6, blur: 16, color: "#0b1c33", opacity: 50 },
      ],
      padding: [20, 20, 20, 20],
      text: {
        ...DEFAULT_STYLE.text,
        font: "Chakra Petch",
        color: "#eaf2fc",
        accent: "#ffd873",
      },
    },
  },
  {
    id: "chalkboard",
    name: "Chalkboard",
    // The bevel is its wooden frame.
    style: {
      ...DEFAULT_STYLE,
      fills: [
        gradient(150, "#2b5443", "#214235"),
        pattern("grain", "#eef4ee", 10, 120),
      ],
      borders: [{ ...DEFAULT_BORDER, width: 1.5, color: "#4a2f17" }],
      radius: [6, 6, 6, 6],
      shadows: [
        { ...DEFAULT_SHADOW, blur: 16, opacity: 45 },
        { ...DEFAULT_BEVEL, size: 11, light: "#b98450", dark: "#7a4f29" },
      ],
      padding: [28, 28, 28, 28],
      text: { ...DEFAULT_STYLE.text, color: "#f1f5ee", accent: "#ffe08a" },
    },
  },
];

/** Size of a new card with a built-in component, in px: the shape that suits it. */
export const BUILT_IN_SIZE: Record<string, Pick<Rect, "w" | "h">> = {
  "led-bar": { w: 366, h: 156 },
  "rgb-edge": { w: 366, h: 252 },
  "jelly-glass": { w: 240, h: 252 },
  // Drawn as a tall card. As high as two low cards and the default gap.
  "armor-plate": { w: 240, h: 324 },
  "hud-panel": { w: 366, h: 252 },
  "led-sign": { w: 366, h: 156 },
  "armor-plate-wide": { w: 366, h: 156 },
  "armor-plate-square": { w: 240, h: 252 },
  "carbon-shell": { w: 366, h: 252 },
  "loot-card": { w: 240, h: 324 },
  "comic-panel": { w: 366, h: 252 },
  "petal-paper": { w: 240, h: 252 },
  cockpit: { w: 366, h: 252 },
  "paper-stack": { w: 366, h: 252 },
  blueprint: { w: 366, h: 252 },
  chalkboard: { w: 366, h: 252 },
};

/** Whether a component is built in, maybe changed by the user. */
export const isBuiltIn = (id: string) => BUILT_IN.some((c) => c.id === id);

/** Look of a new card, the same for every widget so they match. Its colors follow the page's. Adding a widget to a card that exists keeps that card's look, see `setWidget`. */
export const CARD_STYLE: Style = {
  ...DEFAULT_STYLE,
  fills: [solid("")],
  radius: [16, 16, 16, 16],
  padding: [16, 16, 16, 16],
  text: { ...DEFAULT_STYLE.text, color: "", accent: "" },
};

const placed = (valign: Align) => ({ ...CARD_STYLE.text, valign });

/** What a widget changes in CARD_STYLE for its shape. */
export const WIDGET_STYLE: Partial<Record<CardType, Partial<Style>>> = {
  "world-clock": { text: placed("center") },
  shortcut: { text: placed("center") },
  // Read from the top.
  calendar: { text: placed("start") },
  note: { text: placed("start") },
  todo: { text: placed("start") },
  progress: { text: placed("start") },
  habits: { text: placed("start") },
  music: { text: placed("center") },
  games: { text: placed("start") },
  airing: { text: placed("start") },
  weather: { text: placed("start") },
  focus: { text: placed("center") },
  "cpu-ram": { text: placed("center") },
  battery: { text: placed("center") },
  // Up to the edges of the card.
  pictures: { padding: [0, 0, 0, 0] },
  // The bed stands on the bottom of the card.
  pet: {
    padding: [12, 12, 0, 12],
    text: { ...placed("end"), align: "center" },
  },
  "led-board": { padding: [10, 10, 10, 10] },
  // A pill, like the browser's own search bar.
  search: {
    radius: [999, 999, 999, 999],
    padding: [0, 20, 0, 20],
    text: placed("center"),
  },
};
