import { obj, safeUrl } from "@/utils";
import { daysBetween } from "./countdown";
import { isDay } from "./todo";

/** A game being given away. */
export interface Game {
  id: number;
  title: string;
  /** "" when it isn't known, like `worth` and `image`. */
  shop: string;
  /** Usual price, e.g. "$19.99". */
  worth: string;
  /** 460 × 215. */
  image: string;
  /** Opens the page to get it from. */
  url: string;
  /** Last day to get it, YYYY-MM-DD. */
  end: string;
}

/** Splits "PlateUp! (Epic Games) Giveaway" into the game and its shop. */
export function splitTitle(text: string): [title: string, shop: string] {
  const found = /^(.+?)\s*\(([^()]+)\)[^()]*\bgiveaway\s*$/i.exec(text);
  if (found) return [found[1].trim(), found[2].trim()];
  return [text.replace(/(\s+key)?\s+giveaway\s*$/i, "").trim(), ""];
}

/** Reads a list from GamerPower. Games without an end date are left out: most were given away long ago. */
export const parseGames = (raw: unknown): Game[] =>
  (Array.isArray(raw) ? raw : []).flatMap((item) => {
    const { id, title, worth, image, end_date, open_giveaway_url } = obj(item);
    if (
      typeof id !== "number" ||
      typeof title !== "string" ||
      typeof end_date !== "string" ||
      typeof open_giveaway_url !== "string"
    )
      return [];
    const [name, shop] = splitTitle(title);
    const url = safeUrl(open_giveaway_url);
    // The time that follows is 23:59 whenever the giveaway really ends, so only the day is used.
    const end = end_date.slice(0, 10);
    if (!name || !url || !isDay(end)) return [];
    return {
      id,
      title: name,
      shop,
      worth: typeof worth === "string" && worth !== "N/A" ? worth : "",
      image: typeof image === "string" ? safeUrl(image) : "",
      url,
      end,
    };
  });

/** `days`: from today until its last day. */
export interface Offer extends Game {
  days: number;
}

/** The games that can still be had, the one ending soonest first. `now`: today, YYYY-MM-DD. */
export const offers = (games: Game[], now: string): Offer[] =>
  games
    .map((game) => ({ ...game, days: daysBetween(now, game.end) }))
    .filter((game) => game.days >= 0)
    .sort((a, b) => a.days - b.days);

export function leftText(days: number) {
  if (days === 0) return "Ends today";
  return days === 1 ? "1 day left" : `${days} days left`;
}
