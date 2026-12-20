import type {
  BorderEdges,
  BorderLook,
  BorderSide,
  CardData,
  CardType,
  ClockFace,
  Component,
  CountdownLook,
  Fill,
  FocusLook,
  Frame,
  GamesLook,
  Gradient,
  GreetingLook,
  ImageFill,
  ImageFit,
  Overflow,
  PicturesEvery,
  PicturesLook,
  ProgressLook,
  Rect,
  SearchIcon,
  Style,
  TodoFilter,
} from "./types";

/** Smallest side of a card, in px. */
export const MIN_PX = 24;
/** Limits for a card, in px: how far it can be from the frame's corner, and its largest side. */
export const FAR_PX = 20000;
/** How much of a card always stays inside the frame, so it can be grabbed and dragged back. */
export const KEEP_PX = 24;
/** Most fills a frame or a card can have. */
export const MAX_FILLS = 5;
/** Most colors a gradient can have. */
export const MAX_STOPS = 5;

/** Longest component name, so it fits the properties panel. */
export const MAX_NAME = 30;

export const WIDGET_NAMES: Record<Exclude<CardType, "empty">, string> = {
  clock: "Clock",
  calendar: "Calendar",
  countdown: "Countdown",
  weather: "Weather",
  greeting: "Greeting",
  link: "Shortcut",
  note: "Note",
  todo: "To-do",
  progress: "Progress",
  games: "Free games",
  focus: "Focus timer",
  pictures: "Pictures",
  system: "CPU & RAM",
  search: "Search",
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
export const GRADIENT_SHAPES: Record<Gradient["shape"], string> = {
  linear: "Linear",
  radial: "Radial",
};
export const OVERFLOWS: Record<Overflow, string> = {
  clip: "Clip content",
  auto: "Scroll content",
};

/** Font of a digital display, bundled with the app: see @font-face in style.css. */
export const LED_FONT = "DSEG7 Modern";

export const BORDER_LOOKS: Record<BorderLook, string> = {
  solid: "Solid",
  rgb: "RGB",
  bar: "RGB bar",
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

export const CLOCK_FACES: Record<ClockFace, string> = {
  text: "Text",
  led: "Digital",
  analog: "Analog",
};

export const GREETING_LOOKS: Record<GreetingLook, string> = {
  text: "Text",
  scene: "Scene",
};

export const COUNTDOWN_LOOKS: Record<CountdownLook, string> = {
  number: "Number",
  timer: "Timer",
  list: "List",
};

export const TODO_FILTERS: Record<TodoFilter, string> = {
  all: "All",
  open: "To do",
  today: "Today",
  done: "Done",
};

export const PROGRESS_LOOKS: Record<ProgressLook, string> = {
  bars: "Bars",
  episodes: "Blocks",
  next: "Up next",
};

export const GAMES_LOOKS: Record<GamesLook, string> = {
  list: "List",
  covers: "Covers",
  spotlight: "Spotlight",
};

export const FOCUS_LOOKS: Record<FocusLook, string> = {
  digits: "Digits",
  minutes: "Minutes",
  water: "Water",
};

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

/** The engines Chrome offers in Vietnam. */
export const SEARCH_ICONS: Record<SearchIcon, string> = {
  magnifier: "Magnifier",
  google: "Google",
  bing: "Bing",
  coccoc: "Cốc Cốc",
  yahoo: "Yahoo",
  duckduckgo: "DuckDuckGo",
};
/** Shown in an empty search box when the user hasn't set their own text. */
export const SEARCH_PLACEHOLDER = "What are you looking for?";
/** Website whose icon Chrome shows: having searched there once is enough. */
export const SEARCH_SITES: Record<Exclude<SearchIcon, "magnifier">, string> = {
  google: "https://www.google.com/",
  bing: "https://www.bing.com/",
  coccoc: "https://coccoc.com/",
  yahoo: "https://search.yahoo.com/",
  duckduckgo: "https://duckduckgo.com/",
};

export const DEFAULT_DATA: CardData = {
  empty: {},
  clock: { face: "text", seconds: false, hour12: false, showDate: true },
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
  weather: { city: "" },
  greeting: { look: "scene", name: "" },
  link: { title: "", url: "", icon: "", showTitle: true },
  note: { html: "" },
  todo: { tasks: [], filter: "all" },
  progress: { look: "bars", items: [], current: "" },
  games: { look: "list" },
  focus: { look: "digits", work: 25, rest: 5, longRest: 15, rounds: 4 },
  pictures: { look: "full", images: [], every: "tab", shuffle: false },
  system: {},
  search: { icon: "magnifier", placeholder: "" },
};

/** Size of a new card, in px. Two cards and the default gap are as wide as the widest ones. */
export const DEFAULT_SIZE: Record<CardType, Pick<Rect, "w" | "h">> = {
  empty: { w: 240, h: 252 },
  clock: { w: 492, h: 252 },
  calendar: { w: 240, h: 252 },
  countdown: { w: 240, h: 156 },
  weather: { w: 240, h: 156 },
  greeting: { w: 492, h: 120 },
  link: { w: 240, h: 252 },
  note: { w: 366, h: 252 },
  todo: { w: 240, h: 252 },
  progress: { w: 240, h: 252 },
  games: { w: 240, h: 252 },
  focus: { w: 240, h: 252 },
  pictures: { w: 240, h: 252 },
  system: { w: 240, h: 156 },
  search: { w: 492, h: 54 },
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

/** A picture as it is added to a card. Less is cut off at the top than at the bottom: faces are mostly in the upper half. */
export const newPicture = (image: string): ImageFill => ({
  type: "image",
  image,
  fit: "fill",
  x: 50,
  y: 25,
  blur: 0,
  opacity: 100,
  visible: true,
});

export const DEFAULT_FRAME: Frame = {
  padding: [12, 12, 12, 12],
  gapX: 12,
  gapY: 12,
  fills: [solid(DARK)],
};

export const DEFAULT_STYLE: Style = {
  fills: [solid("#13719e")],
  opacity: 100,
  border: {
    look: "solid",
    width: 0,
    color: LIGHT,
    stops: [
      { color: "#ff2b2b", opacity: 100, at: 0 },
      { color: "#ffd21f", opacity: 100, at: 25 },
      { color: "#22e06a", opacity: 100, at: 50 },
      { color: "#2a8cff", opacity: 100, at: 75 },
      { color: "#f03bd0", opacity: 100, at: 100 },
    ],
    glow: 65,
    side: "bottom",
    image: "",
    ratio: 1,
    corner: 30,
    edges: "stretch",
    inset: 100,
  },
  radius: [0, 0, 0, 0],
  shadow: { x: 0, y: 8, blur: 24, color: DARK, opacity: 0 },
  blur: 0,
  padding: [12, 12, 12, 12],
  text: {
    font: "Segoe UI",
    size: 100,
    lineHeight: 100,
    weight: 400,
    color: LIGHT,
    accent: "",
    align: "start",
    valign: "end",
  },
  overflow: "clip",
};

/** The dark fill keeps light text readable even over white. */
export const GLASS: Component = {
  id: "glass",
  name: "Glassmorphism",
  style: {
    ...DEFAULT_STYLE,
    fills: [solid(DARK, 67)],
    radius: [16, 16, 16, 16],
    shadow: { ...DEFAULT_STYLE.shadow, blur: 32, opacity: 25 },
    blur: 10,
    padding: [16, 16, 16, 16],
  },
};

/** Built-in components, in every layout: they can be changed but not deleted. Text on every one reaches a contrast of 4.5:1. */
/** Border with a frame from assets/border-images. The corners take a third of it, and only its line pushes the content in. */
const frame = (
  image: string,
  edges: BorderEdges = "stretch",
): Style["border"] => ({
  ...DEFAULT_STYLE.border,
  look: "image",
  width: 66,
  image,
  corner: 100 / 3,
  edges,
  inset: 27,
});

export const BUILT_IN: Component[] = [
  GLASS,
  {
    id: "paper",
    name: "Paper",
    style: {
      ...DEFAULT_STYLE,
      fills: [solid("#f4efe4")],
      radius: [6, 6, 6, 6],
      shadow: { x: 0, y: 6, blur: 20, color: DARK, opacity: 35 },
      padding: [16, 16, 16, 16],
      text: {
        ...DEFAULT_STYLE.text,
        font: "Literata",
        color: "#2b2722",
        accent: "#0b6b4f",
      },
    },
  },
  {
    id: "ink",
    name: "Ink",
    style: {
      ...DEFAULT_STYLE,
      fills: [solid("#08090b")],
      border: { ...DEFAULT_STYLE.border, width: 1, color: "#34363d" },
      radius: [12, 12, 12, 12],
      padding: [16, 16, 16, 16],
    },
  },
  {
    id: "neubrutalism",
    name: "Neubrutalism",
    style: {
      ...DEFAULT_STYLE,
      fills: [solid("#ffd84d")],
      border: { ...DEFAULT_STYLE.border, width: 3, color: DARK },
      radius: [8, 8, 8, 8],
      shadow: { x: 6, y: 6, blur: 0, color: DARK, opacity: 100 },
      padding: [16, 16, 16, 16],
      text: {
        ...DEFAULT_STYLE.text,
        weight: 700,
        color: DARK,
        accent: "#1546b8",
      },
    },
  },
  {
    id: "eclipse",
    name: "Eclipse",
    style: {
      ...DEFAULT_STYLE,
      // Two stops at the same place make a sharp edge: a red line across the corner.
      fills: [
        {
          type: "gradient",
          shape: "linear",
          angle: 118,
          stops: [
            { color: "#0d0d10", opacity: 100, at: 88 },
            { color: "#e0102a", opacity: 100, at: 88 },
            { color: "#e0102a", opacity: 100, at: 89.2 },
            { color: "#1b1b20", opacity: 100, at: 89.2 },
          ],
          opacity: 100,
          visible: true,
        },
      ],
      border: { ...DEFAULT_STYLE.border, width: 1, color: "#3a3b42" },
      radius: [2, 18, 2, 18],
      padding: [16, 16, 16, 16],
      text: {
        ...DEFAULT_STYLE.text,
        font: "Chakra Petch",
        weight: 600,
        accent: "#ff3347",
      },
    },
  },
  {
    id: "armor",
    name: "Armor",
    style: {
      ...DEFAULT_STYLE,
      fills: [solid("#26282c")],
      border: { ...DEFAULT_STYLE.border, width: 2, color: "#4a4d52" },
      radius: [4, 4, 4, 4],
      // Not blurred: a yellow line under the card.
      shadow: { x: 0, y: 4, blur: 0, color: "#f2a900", opacity: 100 },
      padding: [16, 16, 16, 16],
      text: {
        ...DEFAULT_STYLE.text,
        font: "Chakra Petch",
        weight: 600,
        accent: "#f2a900",
      },
    },
  },
  {
    id: "led-bar",
    name: "LED bar",
    style: {
      ...DEFAULT_STYLE,
      fills: [solid(DARK)],
      border: { ...DEFAULT_STYLE.border, look: "bar", width: 4, glow: 0 },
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
      border: { ...DEFAULT_STYLE.border, look: "rgb", width: 2 },
      radius: [12, 12, 12, 12],
      padding: [16, 16, 16, 16],
    },
  },
  {
    id: "terminal",
    name: "Terminal",
    style: {
      ...DEFAULT_STYLE,
      fills: [solid("#0a140d", 96)],
      border: { ...DEFAULT_STYLE.border, width: 1, color: "#2c5a38" },
      radius: [4, 4, 4, 4],
      padding: [16, 16, 16, 16],
      text: {
        ...DEFAULT_STYLE.text,
        font: "Consolas",
        color: "#7be495",
        accent: "#39ff88",
      },
    },
  },
  {
    id: "sakura",
    name: "Sakura",
    style: {
      ...DEFAULT_STYLE,
      fills: [solid("#fff6f6")],
      border: frame("sakura"),
      radius: [14, 14, 14, 14],
      text: {
        ...DEFAULT_STYLE.text,
        font: "Literata",
        color: "#4b2530",
        accent: "#b32e5c",
      },
    },
  },
  {
    id: "night-blossoms",
    name: "Night blossoms",
    style: {
      ...DEFAULT_STYLE,
      fills: [solid("#171b29")],
      border: frame("night-blossoms"),
      radius: [6, 6, 6, 6],
      text: {
        ...DEFAULT_STYLE.text,
        font: "Literata",
        color: "#f1ebe6",
        accent: "#f5a9bf",
      },
    },
  },
  {
    id: "manga",
    name: "Manga",
    style: {
      ...DEFAULT_STYLE,
      fills: [solid("#fbfaf6")],
      border: frame("manga"),
      radius: [2, 2, 2, 2],
      text: {
        ...DEFAULT_STYLE.text,
        weight: 600,
        color: "#15161a",
        accent: "#c4161c",
      },
    },
  },
  {
    id: "ribbon-star",
    name: "Ribbon star",
    style: {
      ...DEFAULT_STYLE,
      fills: [solid("#eef7fb")],
      border: frame("ribbon-star", "repeat"),
      radius: [20, 20, 20, 20],
      text: {
        ...DEFAULT_STYLE.text,
        color: "#27334a",
        accent: "#b83a6b",
      },
    },
  },
  {
    id: "waves",
    name: "Waves",
    style: {
      ...DEFAULT_STYLE,
      fills: [solid("#f6efe0")],
      border: frame("waves", "repeat"),
      radius: [4, 4, 4, 4],
      text: {
        ...DEFAULT_STYLE.text,
        font: "Literata",
        color: "#1b2c44",
        accent: "#b22d20",
      },
    },
  },
  {
    id: "cat",
    name: "Cat",
    style: {
      ...DEFAULT_STYLE,
      fills: [solid("#fdf3e3")],
      border: frame("cat"),
      radius: [22, 22, 22, 22],
      text: {
        ...DEFAULT_STYLE.text,
        color: "#3a2f2c",
        accent: "#b4501c",
      },
    },
  },
];

/** Whether a component is built in, maybe changed by the user. */
export const isBuiltIn = (id: string) => BUILT_IN.some((c) => c.id === id);

/** Look of a new card, the same for every widget so they match. Adding a widget to a card that exists keeps that card's look. */
export const CARD_STYLE: Style = {
  ...DEFAULT_STYLE,
  fills: [solid("#24262d")],
  radius: [16, 16, 16, 16],
  padding: [16, 16, 16, 16],
};

/** What a widget changes in CARD_STYLE for its shape. */
export const WIDGET_STYLE: Partial<Record<CardType, Partial<Style>>> = {
  // Often small, so more room for the icon.
  link: { padding: [12, 12, 12, 12] },
  // A pill, like the browser's own search bar.
  search: {
    radius: [999, 999, 999, 999],
    padding: [0, 20, 0, 20],
    text: { ...DEFAULT_STYLE.text, valign: "center" },
  },
};
