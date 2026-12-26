export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Point = [x: number, y: number];

/** Four sides in the order top, right, bottom, left; or four corners clockwise from the top left. */
export type Four = [number, number, number, number];
export type Overflow = "clip" | "auto";
export type Align = "start" | "center" | "end";
/** Clockwise from the top left, in the order of `Four`. */
export type Corner = "topLeft" | "topRight" | "bottomRight" | "bottomLeft";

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

/** A corner cut off at 45°, `size` px along each side. Its `radius` is then not used. */
interface CornerCut {
  type: "corner";
  corner: Corner;
  size: number;
}
/** A dent with 45° ends, `width` px at the edge, centered `at` percent along the side, read from the left or the top. Keeps its size when the card is resized. */
interface NotchCut {
  type: "notch";
  side: BorderSide;
  at: number;
  width: number;
  depth: number;
}
/** A dent with 45° ends, between `from` and `to` percent along the side, read from the left or the top. Grows with the card. */
interface RecessCut {
  type: "recess";
  side: BorderSide;
  from: number;
  to: number;
  depth: number;
}
export type Cut = CornerCut | NotchCut | RecessCut;
/** A drawing all over: dots, slanted lines, lines across like an old screen, film grain, or squares; or one as large as the card, as in a comic: dots that shrink away from a corner, or lines that run to the middle. */
export type PatternKind =
  "dots" | "lines" | "scan" | "grain" | "grid" | "halftone" | "speed";
export type Fill = FillBase &
  /** color: "" is Auto, the page's Card color; only on a card. */
  (
    | { type: "color"; color: string }
    | ({ type: "gradient" } & Gradient)
    /** image: image id in images.ts, '' when none is chosen. x, y: position in percent, 50 is centered; unused by "tile". scale: size in percent, at least 100 for "fill"; also where "fill" and "fit" grow from. contrast: in percent, 100 leaves the image as it is. */
    | {
        type: "image";
        image: string;
        fit: ImageFit;
        x: number;
        y: number;
        blur: number;
        scale: number;
        contrast: number;
      }
    /** scale: size of the drawing in percent. */
    | { type: "pattern"; pattern: PatternKind; color: string; scale: number }
  );
export type ImageFill = Extract<Fill, { type: "image" }>;

/** Something that moves over a card or the page: petals and leaves that fall, snow, stars that twinkle, fireflies, hearts that float up, waves at the bottom, a honeycomb or traces with light running over them. */
export type EffectType =
  | "none"
  | "sakura"
  | "leaves"
  | "snow"
  | "rain"
  | "stars"
  | "fireflies"
  | "hearts"
  | "bubbles"
  | "embers"
  | "waves"
  | "hex"
  | "circuit";
/** How many of them, for the size of the card or the page. */
export type EffectAmount = "few" | "some" | "many";
/** color: "" is Auto, the effect's own colors. speed: percent, 100 as made. over: above the content, on the page above every card; else under it, over the fills. */
export interface Effect {
  type: EffectType;
  color: string;
  amount: EffectAmount;
  speed: number;
  over: boolean;
}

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
  effect: Effect;
  /** Along the edges of the window. The cards' area keeps inside it. Later borders sit on top of earlier ones. */
  borders: Border[];
  /** "clip": cards past the edges are cut off, and new ones that don't fit go to the top left corner. */
  overflow: Overflow;
}

/** One color, lights in every color, or a picture of a frame. */
export type BorderLook = "solid" | "rgb" | "image";
/** How the sides of a frame's picture fill the sides of a card. */
export type BorderEdges = "stretch" | "repeat";
export type BorderSide = "top" | "right" | "bottom" | "left";

/** A shadow cast by the card's shape: "drop" behind the card, "inner" in from its edges. */
export interface CastShadow {
  type: "drop" | "inner";
  x: number;
  y: number;
  blur: number;
  color: string;
  opacity: number;
  visible: boolean;
}

/** A raised rim along the inside of the card's edges, lit from the top left. */
export interface Bevel {
  type: "bevel";
  /** Width, px. */
  size: number;
  /** Color of the edges facing up or left; those facing down or right take `dark`, the diagonal ones a mix of the two. */
  light: string;
  dark: string;
  visible: boolean;
}

export type Shadow = CastShadow | Bevel;

/** One layer of a card's border. */
export interface Border {
  look: BorderLook;
  width: number;
  /** Used by "solid", and by "image" while it has no image. */
  color: string;
  /** Color the image is tinted with, keeping its whites. "": not tinted. Only used by "image". */
  tint: string;
  /** Colors of the lights, at least 2. Only used by "rgb", like `glow`. */
  stops: Stop[];
  /** Light cast around the card, in percent. */
  glow: number;
  /** Where "solid" and "rgb" go: all around, or along one side. */
  side: "all" | BorderSide;
  /** Image id, "" when none is chosen. Only used by "image", like the rest below. */
  image: string;
  /** Width of the image divided by its height. */
  ratio: number;
  /** Size of the image's corners, which keep their shape: percent of its shorter side. */
  corner: number;
  edges: BorderEdges;
  /** How far the frame pushes the content in: percent of its width. Below 100, large corners can reach over the content. */
  inset: number;
  /** How far out of the card the frame starts, px. The card's cuts cut it off. */
  outset: number;
  /** Hidden, it is drawn nowhere and takes no room. */
  visible: boolean;
}

/** The look of a card, kept separate so components can share it. */
export interface Style {
  fills: Fill[];
  effect: Effect;
  opacity: number;
  /** Later borders sit on top of earlier ones. */
  borders: Border[];
  radius: Four;
  /** Parts cut out of the card's edges. The border and shadow follow them. */
  cuts: Cut[];
  /** Later shadows sit on top of earlier ones. */
  shadows: Shadow[];
  /** Frosted glass: blurs whatever is behind the card. */
  blur: number;
  padding: Four;
  /** Between the things a widget shows, px. null: the widget's own, which grows with its text; a Group's is 12. gapX: for those side by side. */
  gapX: number | null;
  gapY: number | null;
  /** size: percentage of the font size computed from the card. lineHeight: percentage of the widget's own line height. trim: no room above the capitals and below the baseline, as if the box were cut to the letters. */
  text: {
    font: string;
    size: number;
    lineHeight: number;
    weight: number;
    /** "": Auto, the page's Text color. */
    color: string;
    /** Color of what is beside the main text, e.g. the date under a clock. "": Auto, the text color at 70% when the card sets its own, else the page's Secondary text color. */
    secondary: string;
    /** Color of the widget's main part, e.g. the time of a clock. "": Auto, the page's Accent color. Only a component's cards and a pet's have their own. */
    accent: string;
    align: Align;
    valign: Align;
    trim: boolean;
    /** px out from the letters, 0 for none. */
    outline: number;
    outlineColor: string;
  };
  overflow: Overflow;
}

/** What drawing a border needs. */
export type Bordered = Pick<Style, "radius" | "opacity"> & { border: Border };

/** A look shared by several cards. Their content, place and size stay their own. */
export interface Component {
  id: string;
  name: string;
  style: Style;
}

/** How the clock shows the time: plain text, digits of a digital display, or a dial with hands. */
export type ClockFace = "text" | "led" | "analog";

/** A white logo on a tile in the brand's color, or every logo in the card's accent color. */
export type LogoColor = "tiles" | "mono";

/** An icon the user chose: at most one of these isn't "". Without any, a site shows its brand's logo or its first letter, and a search box the magnifier. */
export interface IconChoice {
  /** An emoji, letters or an image address. */
  icon: string;
  /** A key of LOGO_NAMES. */
  logo: string;
  /** Id of an image from the computer. */
  image: string;
  /** Name of one of the app's own icons. */
  glyph: string;
}

/** Several sites in one card: icons with their names below, or a list of names. */
export type ShortcutLook = "grid" | "list";
export interface Site extends IconChoice {
  id: string;
  /** "" shows the brand or the address. */
  title: string;
  url: string;
}

/** Just the words, or over a landscape that follows the time of day. */
export type GreetingLook = "text" | "scene";

/** The next date as a number of days, or down to the second; or every date. */
export type CountdownLook = "number" | "timer" | "list";
export interface CountdownDate {
  id: string;
  title: string;
  /** YYYY-MM-DD, "" until chosen. */
  day: string;
}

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
export type ProgressLook = "episodes" | "next";
/** Something being watched, read or played. */
export interface ProgressItem {
  id: string;
  title: string;
  done: number;
  /** 0 when it isn't known. */
  total: number;
}

/** A day around now for each city, the world with its lit half, or a dial for each city. */
export type WorldClockLook = "daylight" | "map" | "dials";
export interface City {
  id: string;
  name: string;
  /** Time zone, e.g. "Asia/Tokyo". */
  zone: string;
  lat: number;
  lon: number;
}

/** The first game, large, or every game. */
export type StaminaLook = "single" | "list";
/** Games whose stamina is known, to start from, and any other. */
export type GachaGame =
  | "genshin"
  | "star-rail"
  | "zenless"
  | "wuthering"
  | "arknights"
  | "endfield"
  | "custom";
export type StoneShape =
  "crystal" | "star" | "hexagon" | "drop" | "rhombus" | "prism" | "round";
/** What fills up with the stamina: a cut stone that lights up, or a blossom that opens. */
export type StaminaShape = StoneShape | "blossom";
/** A game's stamina. Only holds the last number typed and when, never a count, so it stays right with the tab closed. */
export interface StaminaGame {
  id: string;
  game: GachaGame;
  /** "" for the game's own. */
  name: string;
  /** The most it refills to; the player can have more. */
  max: number;
  /** For one point. */
  minutes: number;
  shape: StaminaShape;
  amount: number;
  /** When there was `amount`, in ms. */
  at: number;
}

/** The last days of every habit in a row, a plant for each, or one habit's weeks. */
export type HabitsLook = "chain" | "garden" | "grid";
/** Something to do every day. */
export interface Habit {
  id: string;
  title: string;
  /** The days it was done, YYYY-MM-DD, earliest first and none twice. */
  days: string[];
}

/** A record sliding out of its sleeve, or bars that move with the sound. */
export type MusicLook = "record" | "spectrum";
/** A sound file from the computer. */
export interface Song {
  /** Also of its file: see services/music.ts. */
  id: string;
  name: string;
  /** "" when the file doesn't tell. */
  artist: string;
  /** In seconds. */
  length: number;
  /** Id of the image that came with the file, "" for none. */
  cover: string;
  /** How loud each part of the song is, from 0 to 100: WAVE_PARTS of them. */
  wave: number[];
}

/** A small picture beside each game, bigger pictures in a grid, or one game at a time. */
export type GamesLook = "list" | "covers" | "spotlight";

/** How much a cat is on the move. */
export type PetMood = "lazy" | "normal" | "playful";
export type BedLook = "basket" | "box" | "cushion";

/** Where a show is made, as AniList tells it. */
export type AiringCountry = "JP" | "CN" | "KR" | "other";
/** TV series, shorts under 15 minutes, series made for the web, and the rest: films, OVAs, specials. */
export type AiringFormat = "tv" | "short" | "web" | "other";
/** Fewest people who have the show on their AniList list. */
export type AiringFans = "any" | "1k" | "5k" | "20k";

/** Posters of the next episodes, a week a day at a time (in columns of posters on wide cards), or the next episode with the time left. */
export type AiringLook = "covers" | "week" | "next";

/** The time left in large digits, one block for each minute, or water filling the card. */
export type FocusLook = "digits" | "minutes" | "water";

/** Graphs of the last minute, a tile for each thread of the processor and for each GB of memory, or an LED panel. */
export type CpuRamLook = "graph" | "cores" | "led";
/** The processor or the memory. */
export type CpuRamRow = "cpu" | "ram";

/** The battery drawn big, digits and ten lights, five pixel hearts, or the battery filling the card with the words inside. */
export type BatteryLook = "cell" | "led" | "hp" | "inside";

/** The weather now above that of the next hours, or only now, over a landscape under the same sky. */
export type WeatherLook = "forecast" | "scene";

/** One picture over the whole card, many at once, slanted panels like a page of manga, or one open beside thin strips. */
export type PicturesLook = "full" | "grid" | "panels" | "accordion";
/** When the pictures change: each time a tab is opened, every hour or every day. */
export type PicturesEvery = "tab" | "hour" | "day";

/** A marquee's band lies across the card, or runs from its bottom left corner up to the top right one, or down to the bottom right one. */
export type MarqueeSlant = "flat" | "up" | "down";
/** Where a marquee's words run to. */
export type MarqueeDirection = "left" | "right";
/** Words a marquee shows, with a look of their own. color: "" for the card's text color. outline, outlineColor: 0 and "" for the card's. */
export interface MarqueePhrase {
  id: string;
  text: string;
  color: string;
  outline: number;
  outlineColor: string;
}

/** How an LED board's words come and go: all of them round and round as in a marquee, or a phrase at a time, its dots lighting up at random or opening from the middle. */
export type LedEffect = "scroll" | "dissolve" | "open";

/** The widget inside a card and its content. The rest of the card is a wrapper that stays the same when the widget changes. */
export interface CardData {
  /** No widget yet. */
  empty: Record<string, never>;
  /** hour12: unused by the "analog" face. */
  clock: {
    face: ClockFace;
    showDate: boolean;
    seconds: boolean;
    hour12: boolean;
  };
  /** cities: in the order they show, but for the "map" look, which goes from west to east. showTitle: the line "World clock" at the top. */
  "world-clock": { look: WorldClockLook; cities: City[]; showTitle: boolean };
  calendar: Record<string, never>;
  /** dates: in the order they were added. */
  countdown: { look: CountdownLook; dates: CountdownDate[] };
  /** city: as typed, e.g. "Hanoi" or "Paris, Texas"; "" until chosen. */
  weather: { look: WeatherLook; city: string };
  /** name: "" greets without a name. */
  greeting: { look: GreetingLook; name: string };
  /** look: only for several sites. color: of the logos, for sites in model/brands.ts. showTitle: not used by the "list" look. sites: at least one, in the order they show. */
  shortcut: {
    look: ShortcutLook;
    color: LogoColor;
    showTitle: boolean;
    sites: Site[];
  };
  /** html: formatted text. Not trusted: goes through cleanHtml before it is shown. */
  note: { html: string };
  /** tasks: in the order they were added. showTitle: the line "To-do" at the top, with how many are done. */
  todo: { tasks: Task[]; filter: TodoFilter; showTitle: boolean };
  /** items: in the order they were added. current: id of the item the "next" look shows large, "" until one is chosen. showTitle: the line "Progress" at the top, with how many are finished. */
  progress: {
    look: ProgressLook;
    items: ProgressItem[];
    current: string;
    showTitle: boolean;
  };
  /** habits: in the order they were added. current: id of the one the "grid" look shows, "" until one is chosen. showTitle: the line "Habits" at the top. */
  habits: {
    look: HabitsLook;
    habits: Habit[];
    current: string;
    showTitle: boolean;
  };
  /** games: in the order they show; the "single" look only shows the first. showTitle: the name of its stamina, or the line "Stamina" above a list. */
  stamina: { look: StaminaLook; games: StaminaGame[]; showTitle: boolean };
  /** songs: in the order they play, none twice. resume: a new tab goes on from where the music stopped, instead of from the first song. background: goes on when its tab closes or shows another page, only in the extension. What is playing is not part of the layout: see services/music.ts. */
  music: {
    look: MusicLook;
    songs: Song[];
    resume: boolean;
    background: boolean;
  };
  /** The games themselves are not part of the layout: see services/games.ts. showTitle: the line "Free games" at the top, not used by the "spotlight" look. */
  games: { look: GamesLook; showTitle: boolean };
  /** The episodes are not part of the layout: see services/airing.ts. showTitle: the line "Airing" at the top. countries and formats: those shown, in the order of AIRING_COUNTRIES and AIRING_FORMATS; none shows nothing. */
  airing: {
    look: AiringLook;
    showTitle: boolean;
    countries: AiringCountry[];
    formats: AiringFormat[];
    fans: AiringFans;
  };
  /** work, rest, longRest: lengths in minutes. rounds: of work, before the long rest. Where the timer is, is not part of the layout: see services/focus.ts. */
  focus: {
    look: FocusLook;
    work: number;
    rest: number;
    longRest: number;
    rounds: number;
  };
  /** images: each with its own place and look, in the order they show; none twice. Which one shows is not part of the layout: see components/widgets/pictures/model.ts. */
  pictures: {
    look: PicturesLook;
    images: ImageFill[];
    every: PicturesEvery;
    shuffle: boolean;
  };
  "cpu-ram": { look: CpuRamLook };
  battery: { look: BatteryLook };
  /** placeholder: "" shows the default, SEARCH_PLACEHOLDER. */
  search: IconChoice & { placeholder: string };
  /** phrases: shown one after another in this order, round and round. separator: shown after each, in the secondary text color; "" leaves only a space. speed: px a second. */
  marquee: {
    phrases: MarqueePhrase[];
    separator: string;
    speed: number;
    direction: MarqueeDirection;
    slant: MarqueeSlant;
  };
  /** Like a marquee, in dots of light. phrases: without outlines; the board shows them in this order. separator and direction: only for "scroll". hold: seconds a phrase stays still, for the other effects. speed: px a second, also of a phrase too long for the board while it holds. */
  "led-board": {
    phrases: MarqueePhrase[];
    separator: string;
    speed: number;
    direction: MarqueeDirection;
    effect: LedEffect;
    hold: number;
  };
  /** file: a sticker of model/stickers.ts. image: id of an image from the computer or of a Rio sticker, shown instead of `file`; "" for none. rotate: degrees, clockwise, around its center; the card's box stays upright. colors: a color of the SVG file → the one shown instead, for those changed; of a Rio sticker, only the main color of a part, whose shades follow. lock: the card it is stuck to, or null. */
  sticker: {
    file: string;
    image: string;
    rotate: number;
    colors: Record<string, string>;
    lock: Lock | null;
  };
  /** The card has the bed of a cat, which walks all over the page. fur, ears: "" for the cat's own colors, PET_FUR and PET_EARS; the colors of the bed are the card's. Where the cat is, is not part of the layout: see components/widgets/pet/pet-life.ts. */
  pet: { fur: string; ears: string; mood: PetMood; bed: BedLook };
  /** Holds other cards, as a small page: those whose `group` is its id. */
  group: Record<string, never>;
}
export type CardType = keyof CardData;

/** Where a sticker is stuck on a card. ax, ay: the point of the card it goes with, 0, 0.5 or 1 of its width and height, so it stays at that corner, edge or middle when the card is resized. dx, dy: px from that point to the sticker's center. */
export interface Lock {
  card: string;
  ax: number;
  ay: number;
  dx: number;
  dy: number;
}

/** How a card's label is drawn: see styles/card-label.css. */
export type LabelLook =
  | "tab"
  | "bar"
  | "line"
  | "folder"
  | "pixel"
  | "window"
  | "center"
  | "slash"
  | "frame"
  | "crest"
  | "step"
  | "circuit"
  | "gauge"
  | "hazard";

/** Words along the top of a card, "" for none: a title, and smaller ones at the other end. They are the card's own, not its component's. Stickers and slanted marquees have no top edge to show them on. */
export interface Label {
  /** Whether the card has one. It stays while its texts are empty, and draws nothing then. */
  on: boolean;
  look: LabelLook;
  title: string;
  tag: string;
}

/** x, y, w, h: px from the frame's top left corner. */
interface CardBase extends Rect {
  id: string;
  /** Id of the component this card follows. `style` is still the whole look: the component's, except for the parts changed on this card. */
  component: string | null;
  /** Id of the Group this card is in, or null. Its x and y then count from inside the Group's border and label: see model/group.ts. */
  group: string | null;
  style: Style;
  label: Label;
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

/** A page's colors, which cards use where they have Auto. A component's cards keep the colors it was made with, except Alert, Warning and Positive. */
export interface Palette {
  text: string;
  /** "": Auto, the Text color at 70%. */
  secondary: string;
  accent: string;
  /** Background of a card, in its solid fills set to Auto. */
  card: string;
  /** Something wrong or late: a task past its date, a busy processor, a low battery. */
  alert: string;
  /** Something coming soon: a task due today, a giveaway about to end. */
  warning: string;
  /** Something fine: a battery charging. */
  positive: string;
}

export interface Doc {
  version: 5;
  frame: Frame;
  palette: Palette;
  components: Component[];
  /** Array order is layer order: later cards are on top. */
  cards: Card[];
}
