export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Four sides in the order top, right, bottom, left; or four corners clockwise from the top left. */
export type Four = [number, number, number, number];
export type Overflow = "clip" | "auto";
export type Align = "start" | "center" | "end";

interface FillBase {
  opacity: number;
  visible: boolean;
}
/** One color of a gradient. `at`: position along it, in percent. */
export interface Stop {
  color: string;
  opacity: number;
  at: number;
}
export interface Gradient {
  shape: "linear" | "radial";
  /** Degrees; only used by "linear". */
  angle: number;
  /** At least 2, in the order they were added, not by position. */
  stops: Stop[];
}
export type ImageFit = "fill" | "fit" | "tile";
export type Fill = FillBase &
  (
    | { type: "color"; color: string }
    | ({ type: "gradient" } & Gradient)
    /** image: image id in images.ts, '' when none is chosen. x, y: position in percent, 50 is centered; unused by "tile". */
    | {
        type: "image";
        image: string;
        fit: ImageFit;
        x: number;
        y: number;
        blur: number;
      }
  );
export type ImageFill = Extract<Fill, { type: "image" }>;

/** Size of the window, px. */
export interface Size {
  W: number;
  H: number;
}

export interface Frame {
  /** Room between the cards and the edges: cards snap to it and follow it, and it is kept after the last card when scrolling. */
  padding: Four;
  /** Distances at which cards snap to one another, and that they keep when these change. */
  gapX: number;
  gapY: number;
  /** Later fills sit on top of earlier ones. */
  fills: Fill[];
}

/** One color, lights in every color all around the card or in a bar along one side, or a picture of a frame. */
export type BorderLook = "solid" | "rgb" | "bar" | "image";
/** How the sides of a frame's picture fill the sides of a card. */
export type BorderEdges = "stretch" | "repeat";
export type BorderSide = "top" | "right" | "bottom" | "left";

/** The look of a card, kept separate so components can share it. */
export interface Style {
  fills: Fill[];
  opacity: number;
  border: {
    look: BorderLook;
    width: number;
    /** Used by "solid", and by "image" while it has no image. */
    color: string;
    /** Colors of the lights, at least 2. Only used by "rgb" and "bar", like `glow`. */
    stops: Stop[];
    /** Light cast around the card, in percent. */
    glow: number;
    /** Where the "bar" is. */
    side: BorderSide;
    /** Image id, "" when none is chosen. Only used by "image", like the rest below. */
    image: string;
    /** Width of the image divided by its height. */
    ratio: number;
    /** Size of the image's corners, which keep their shape: percent of its shorter side. */
    corner: number;
    edges: BorderEdges;
    /** How far the frame pushes the content in: percent of its width. Below 100, large corners can reach over the content. */
    inset: number;
  };
  radius: Four;
  shadow: {
    x: number;
    y: number;
    blur: number;
    color: string;
    opacity: number;
  };
  /** Frosted glass: blurs whatever is behind the card. */
  blur: number;
  padding: Four;
  /** Between the parts of a widget, px. null: the widget's own, which grows with its text. gapX: for parts side by side. */
  gapX: number | null;
  gapY: number | null;
  /** size: percentage of the font size computed from the card. lineHeight: percentage of the widget's own line height. trim: no room above the capitals and below the baseline, as if the box were cut to the letters; only for widgets with parts. */
  text: {
    font: string;
    size: number;
    lineHeight: number;
    weight: number;
    color: string;
    /** Color of the widget's main part, e.g. the time of a clock. "" until chosen: the widget's own colors. */
    accent: string;
    align: Align;
    valign: Align;
    trim: boolean;
  };
  overflow: Overflow;
}

/** A look shared by several cards. Their content, place and size stay their own. */
export interface Component {
  id: string;
  name: string;
  style: Style;
}

/** How the clock shows the time: plain text, digits of a digital display, or a dial with hands. */
export type ClockFace = "text" | "led" | "analog";
export type ClockPart = "time" | "date";

/** How one part of a widget looks. All but the opacity is as in the card's text; parts with the same valign are stacked there. */
export interface PartLook {
  font: string;
  weight: number;
  color: string;
  opacity: number;
  size: number;
  lineHeight: number;
  align: Align;
  valign: Align;
  trim: boolean;
}
/** own: only what was changed on this part; the rest follows the card. */
export interface WidgetPart<Id extends string> {
  id: Id;
  visible: boolean;
  own: Partial<PartLook>;
}

/** Just the words, or over a landscape that follows the time of day. */
export type GreetingLook = "text" | "scene";

/** The next date as a number of days, or down to the second; or every date. */
export type CountdownLook = "number" | "timer" | "list";
/** number, unit: the time left, e.g. "12" and "days". */
export type CountdownPart = "title" | "date" | "number" | "unit";
export interface CountdownDate {
  id: string;
  title: string;
  /** YYYY-MM-DD, "" until chosen. */
  day: string;
}

/** text: what is typed, and the placeholder until then. */
export type SearchPart = "icon" | "text";

/** 1 is the most urgent, 0 is none. */
export type Priority = 0 | 1 | 2 | 3;
export interface Task {
  id: string;
  title: string;
  priority: Priority;
  /** YYYY-MM-DD, "" without a date. */
  due: string;
  done: boolean;
}
/** Which tasks a list shows. "today" includes the late ones. */
export type TodoFilter = "all" | "open" | "today" | "done";

/** A bar under each title, one block per episode, or one title shown large. */
export type ProgressLook = "bars" | "episodes" | "next";
/** Something being watched, read or played. */
export interface ProgressItem {
  id: string;
  title: string;
  done: number;
  /** 0 when it isn't known. */
  total: number;
}

/** A small picture beside each game, bigger pictures in a grid, or one game at a time. */
export type GamesLook = "list" | "covers" | "spotlight";

/** The time left in large digits, one block for each minute, or water filling the card. */
export type FocusLook = "digits" | "minutes" | "water";

/** Graphs of the last minute, a tile for each thread of the processor and for each GB of memory, an LED panel, or a fan and memory sticks. */
export type SystemLook = "graph" | "cores" | "led" | "hardware";
/** label: the names, and what is written beside the numbers. graph: the drawing. */
export type SystemPart = "label" | "number" | "graph";
/** The processor or the memory. */
export type SystemRow = "cpu" | "ram";

/** The weather now above that of the next hours, or only now, over a landscape under the same sky. */
export type WeatherLook = "forecast" | "scene";
/** label: the city, the wind or the name of the sky, "High" and "Low", and the hours. temperature: every one, now and later. icon: all of them; a scene has none. */
export type WeatherPart = "label" | "temperature" | "icon";

/** One picture over the whole card, many at once, slanted panels like a page of manga, or one open beside thin strips. */
export type PicturesLook = "full" | "grid" | "panels" | "accordion";
/** When the pictures change: each time a tab is opened, every hour or every day. */
export type PicturesEvery = "tab" | "hour" | "day";

/** The widget inside a card and its content. The rest of the card is a wrapper that stays the same when the widget changes. */
export interface CardData {
  /** No widget yet. */
  empty: Record<string, never>;
  /** hour12: unused by the "analog" face. parts: every one once, from top to bottom. */
  clock: {
    face: ClockFace;
    seconds: boolean;
    hour12: boolean;
    parts: WidgetPart<ClockPart>[];
  };
  calendar: Record<string, never>;
  /** dates: in the order they were added. parts: every one once, from top to bottom, with those of COUNTDOWN_PAIRS together; in the "list" look each is on every row, in a fixed place. */
  countdown: {
    look: CountdownLook;
    dates: CountdownDate[];
    parts: WidgetPart<CountdownPart>[];
  };
  /** city: as typed, e.g. "Hanoi" or "Paris, Texas"; "" until chosen. parts: every one once; each is in several fixed places. */
  weather: {
    look: WeatherLook;
    city: string;
    parts: WidgetPart<WeatherPart>[];
  };
  /** name: "" greets without a name. */
  greeting: { look: GreetingLook; name: string };
  link: { title: string; url: string; icon: string; showTitle: boolean };
  /** html: formatted text. Not trusted: goes through cleanHtml before it is shown. */
  note: { html: string };
  /** tasks: in the order they were added. */
  todo: { tasks: Task[]; filter: TodoFilter };
  /** items: in the order they were added. current: id of the item the "next" look shows large, "" until one is chosen. */
  progress: { look: ProgressLook; items: ProgressItem[]; current: string };
  /** The games themselves are not part of the layout: see services/games.ts. */
  games: { look: GamesLook };
  /** work, rest, longRest: lengths in minutes. rounds: of work, before the long rest. Where the timer is, is not part of the layout: see services/focus.ts. */
  focus: {
    look: FocusLook;
    work: number;
    rest: number;
    longRest: number;
    rounds: number;
  };
  /** images: each with its own place and look, in the order they show; none twice. Which one shows is not part of the layout: see model/pictures.ts. */
  pictures: {
    look: PicturesLook;
    images: ImageFill[];
    every: PicturesEvery;
    shuffle: boolean;
  };
  /** parts: every one once; each is on both rows, in a fixed place. */
  system: {
    look: SystemLook;
    parts: WidgetPart<SystemPart>[];
  };
  /** icon: a key of SEARCH_ICONS. placeholder: "" shows the default, SEARCH_PLACEHOLDER. parts: every one once, from left to right; hiding the text only hides the placeholder. */
  search: {
    icon: string;
    placeholder: string;
    parts: WidgetPart<SearchPart>[];
  };
}
export type CardType = keyof CardData;

/** x, y, w, h: px from the frame's top left corner. */
interface CardBase extends Rect {
  id: string;
  /** Id of the component this card follows. `style` is still the whole look: the component's, except for the parts changed on this card. */
  component: string | null;
  style: Style;
}
export type CardOf<T extends CardType> = CardBase & {
  type: T;
  data: CardData[T];
};
export type Card = { [T in CardType]: CardOf<T> }[CardType];

/** One of the user's pages. Its layout, a Doc, is saved apart from the list of pages. */
export interface Page {
  id: string;
  name: string;
}

export interface Doc {
  version: 3;
  frame: Frame;
  components: Component[];
  /** Array order is layer order: later cards are on top. */
  cards: Card[];
}
