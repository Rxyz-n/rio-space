import { AIRING_FANS_MIN } from "@/model/constants";
import type { AiringCountry, AiringFormat, CardData } from "@/model/types";
import { list, obj, safeUrl } from "@/utils";
import { HOUR } from "@/utils/date";

/** An episode on the schedule. */
export interface Episode {
  /** The show's id on AniList. */
  id: number;
  /** When it airs, in ms. */
  at: number;
  /** Its number. */
  ep: number;
  /** The show's number of episodes; 0 when it isn't known. */
  total: number;
  /** In English when there is one, otherwise in romaji. */
  title: string;
  /** 2:3. */
  cover: string;
  /** Wide; "" for the shows without one. */
  banner: string;
  /** The show's page on AniList. */
  url: string;
  country: AiringCountry;
  format: AiringFormat;
  /** People who have the show on their AniList list. */
  fans: number;
}

const COUNTRIES: Partial<Record<string, AiringCountry>> = {
  JP: "JP",
  CN: "CN",
  KR: "KR",
};
const FORMATS: Partial<Record<string, AiringFormat>> = {
  TV: "tv",
  TV_SHORT: "short",
  ONA: "web",
};

/** Reads a page of AniList's `airingSchedules`. Shows for adults are left out. */
export const parseEpisodes = (raw: unknown): Episode[] => {
  return list(obj(obj(raw).Page).airingSchedules).flatMap((item) => {
    const { airingAt, episode, media } = obj(item);
    const {
      id,
      isAdult,
      episodes,
      title,
      coverImage,
      bannerImage,
      siteUrl,
      countryOfOrigin,
      format,
      popularity,
    } = obj(media);
    const { english, romaji } = obj(title);
    const name =
      (typeof english === "string" && english.trim()) ||
      (typeof romaji === "string" && romaji.trim());
    const { large } = obj(coverImage);
    const url = typeof siteUrl === "string" ? safeUrl(siteUrl) : "";
    if (
      isAdult !== false ||
      typeof id !== "number" ||
      typeof airingAt !== "number" ||
      typeof episode !== "number" ||
      !name ||
      !url
    )
      return [];
    return {
      id,
      at: airingAt * 1000,
      ep: episode,
      total: typeof episodes === "number" ? episodes : 0,
      title: name,
      cover: typeof large === "string" ? safeUrl(large) : "",
      banner: typeof bannerImage === "string" ? safeUrl(bannerImage) : "",
      url,
      country: COUNTRIES[String(countryOfOrigin)] ?? "other",
      format: FORMATS[String(format)] ?? "other",
      fans: typeof popularity === "number" ? popularity : 0,
    };
  });
};

/** Whether a card's filters let an episode show. */
export const passes = (
  e: Episode,
  { countries, formats, fans }: CardData["airing"],
) =>
  countries.includes(e.country) &&
  formats.includes(e.format) &&
  e.fans >= AIRING_FANS_MIN[fans];

export const isFinale = (e: Episode) => e.total > 0 && e.ep === e.total;
export const isNew = (e: Episode) => e.ep === 1;

/** Midnight of a day, on the computer's clock. */
export const startOfDay = (ms: number) => new Date(ms).setHours(0, 0, 0, 0);

/** Midnight a number of days after today's, on the computer's clock. */
export const dayStart = (now: number, days: number) => {
  const day = new Date(startOfDay(now));
  day.setDate(day.getDate() + days);
  return day.getTime();
};

/** Days from today to the day an episode airs: 0 today. Rounded, as a day can be 23 or 25 hours long when the clocks change. */
export const daysFrom = (now: number, at: number) =>
  Math.round((startOfDay(at) - startOfDay(now)) / 86_400_000);

/** The episodes still to come, soonest first. */
export const upcoming = (episodes: Episode[], now: number) =>
  episodes.filter((e) => e.at > now).sort((a, b) => a.at - b.at);

/** Time left until an episode, short enough for a ring: 20m, 5h, 2d. */
export function leftText(now: number, at: number) {
  const minutes = Math.max(1, Math.ceil((at - now) / 60_000));
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours}h` : `${Math.floor(hours / 24)}d`;
}

/** How full the ring is: empty an hour or more before, full when it airs. */
export const ringFill = (now: number, at: number) =>
  1 - Math.min(Math.max(at - now, 0), HOUR) / HOUR;
