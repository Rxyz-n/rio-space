import type { GachaGame, StaminaGame, StaminaShape } from "@/model/types";
import { clamp, timeText } from "@/utils";

/** Largest stamina, and most minutes for a point. */
export const MAX_STAMINA = 9999;
export const MAX_POINT_MINUTES = 999;
/** Longest text typed over a number: a sign and MAX_STAMINA. */
export const MAX_TYPED = 5;

interface Preset {
  name: string;
  /** What the game calls its stamina. */
  stamina: string;
  /** At the highest level, where it depends on the level. */
  max: number;
  /** For one point. */
  minutes: number;
  shape: StaminaShape;
}

export const GACHA: Record<GachaGame, Preset> = {
  genshin: {
    name: "Genshin Impact",
    stamina: "Original Resin",
    max: 200,
    minutes: 8,
    shape: "crystal",
  },
  "star-rail": {
    name: "Honkai: Star Rail",
    stamina: "Trailblaze Power",
    max: 300,
    minutes: 6,
    shape: "star",
  },
  zenless: {
    name: "Zenless Zone Zero",
    stamina: "Battery Charge",
    max: 240,
    minutes: 6,
    shape: "hexagon",
  },
  wuthering: {
    name: "Wuthering Waves",
    stamina: "Waveplate",
    max: 240,
    minutes: 6,
    shape: "drop",
  },
  arknights: {
    name: "Arknights",
    stamina: "Sanity",
    max: 135,
    minutes: 6,
    shape: "rhombus",
  },
  endfield: {
    name: "Arknights: Endfield",
    stamina: "Sanity",
    max: 360,
    minutes: 7.2,
    shape: "prism",
  },
  custom: {
    name: "My game",
    stamina: "Stamina",
    max: 100,
    minutes: 5,
    shape: "round",
  },
};

/** A game as it is when added: with nothing in it, until its number is typed. */
export const newGame = (
  id: string,
  game: GachaGame,
  now: number,
): StaminaGame => {
  const { max, minutes, shape } = GACHA[game];
  return { id, game, name: "", max, minutes, shape, amount: 0, at: now };
};

export const gameName = ({ game, name }: StaminaGame) =>
  name || GACHA[game].name;
/** What the game calls its stamina, unless it was given a name. */
export const staminaName = ({ game, name }: StaminaGame) =>
  name || GACHA[game].stamina;

/** How long a point takes, in ms. */
const pointOf = ({ minutes }: StaminaGame) => 60_000 * minutes;

/** When it is full, in ms; null when it was already as it was typed. */
export const fullAt = (g: StaminaGame) =>
  g.amount < g.max ? g.at + (g.max - g.amount) * pointOf(g) : null;

/** How much there is now. Above the most a game refills to, it stays. */
export function amountAt(g: StaminaGame, now: number) {
  if (g.amount >= g.max) return g.amount;
  const points = Math.floor((now - g.at) / pointOf(g));
  return clamp(g.amount + points, g.amount, g.max);
}

/** The same game, counted from now: with what it has, and the part of the next point that is over. For before a change to it. */
export function countedTo(g: StaminaGame, now: number): StaminaGame {
  const amount = amountAt(g, now);
  const at =
    amount < g.max
      ? g.at + (amount - g.amount) * pointOf(g)
      : Math.max(now, g.at);
  return { ...g, amount, at };
}

/** After typing over its number: "102" is what the game shows now, "-40" is spent and "+60" is added. null when it isn't a number, or changes nothing. */
export function withTyped(
  g: StaminaGame,
  text: string,
  now: number,
): StaminaGame | null {
  const [, sign, digits] = text.match(/^\s*([-−+]?)\s*(\d{1,4})\s*$/) ?? [];
  if (!digits) return null;
  const counted = countedTo(g, now);
  const n = Number(digits);
  const amount = clamp(
    sign === "+" ? counted.amount + n : sign ? counted.amount - n : n,
    0,
    MAX_STAMINA,
  );
  if (amount === counted.amount) return null;
  // Spending doesn't stop the point that is on its way; a number copied from the game says nothing about it.
  return { ...counted, amount, at: sign ? counted.at : now };
}

/** 95 minutes as "1h 35m"; in days from the second one on. */
export function lengthText(minutes: number) {
  const hours = Math.floor(minutes / 60);
  if (hours >= 48) return `${Math.floor(hours / 24)}d ${hours % 24}h`;
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}

/** Whether it is full, and the times about it. */
export interface Refill {
  full: boolean;
  /** Minutes until it is full, or since then; null when it isn't known since when. */
  minutes: number | null;
  /** When it is full: "23:52", or "Sat 10:02" on another day. "" once it is. */
  time: string;
}

/** `clock`: may be behind the moment a number was typed, as a card only looks at the time once a minute. */
export function refillOf(g: StaminaGame, clock: number): Refill {
  const now = Math.max(clock, g.at);
  const end = fullAt(g);
  if (end === null) return { full: true, minutes: null, time: "" };
  if (now >= end)
    return {
      full: true,
      minutes: Math.floor((now - end) / 60_000),
      time: "",
    };
  const day = new Date(end);
  const today = day.toDateString() === new Date(now).toDateString();
  const weekday = day.toLocaleDateString("en-GB", { weekday: "short" });
  return {
    full: false,
    minutes: Math.ceil((end - now) / 60_000),
    time: `${today ? "" : `${weekday} `}${timeText(end)}`,
  };
}
