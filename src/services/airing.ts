import type { Episode } from "@/components/widgets/airing/model";
import {
  dayStart,
  parseEpisodes,
  startOfDay,
} from "@/components/widgets/airing/model";
import { obj } from "@/utils";
import { HOUR } from "@/utils/date";
import { loadUi, saveUi } from "./platform";

/** How long a schedule is used before downloading a new one, in ms. */
const FRESH = 6 * HOUR;
/** At 50 episodes a page, more than any week has. */
const MAX_PAGES = 6;

const QUERY = `query ($from: Int, $to: Int, $page: Int) {
  Page(page: $page, perPage: 50) {
    pageInfo { hasNextPage }
    airingSchedules(airingAt_greater: $from, airingAt_lesser: $to, sort: TIME) {
      airingAt
      episode
      media {
        id
        isAdult
        episodes
        siteUrl
        bannerImage
        title { english romaji }
        coverImage { large }
        countryOfOrigin
        format
        popularity
      }
    }
  }
}`;

/** `at`: when it was downloaded, in ms; `day`: midnight of the day it starts. Shared by every card and tab. Saved under a new key when Episode changes. */
const KEY = "airing.2";
const loadSaved = () =>
  loadUi<{ at: number; day: number; episodes: Episode[] }>(KEY, {
    at: 0,
    day: 0,
    episodes: [],
  });

/** The last schedule downloaded, maybe an old one. */
export const savedEpisodes = () => loadSaved().episodes;

/** The download under way, shared by every card that asks for one meanwhile: AniList allows 30 calls a minute. */
let pending: Promise<Episode[]> | null = null;

/** Downloads the episodes from now until the end of the 7th day, today being the 1st, unless the saved ones are recent and from today. */
export function loadEpisodes(): Promise<Episode[]> {
  const saved = loadSaved();
  const now = Date.now();
  if (now - saved.at < FRESH && saved.day === startOfDay(now))
    return Promise.resolve(saved.episodes);
  pending ??= download(now).finally(() => {
    pending = null;
  });
  return pending;
}

async function download(now: number): Promise<Episode[]> {
  const from = Math.floor(now / 1000);
  const to = Math.floor(dayStart(now, 7) / 1000);
  const episodes: Episode[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const response = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ query: QUERY, variables: { from, to, page } }),
    });
    if (!response.ok) throw new Error(`AniList: ${response.status}`);
    const { data }: { data?: unknown } = obj(await response.json());
    episodes.push(...parseEpisodes(data));
    if (obj(obj(obj(data).Page).pageInfo).hasNextPage !== true) break;
  }
  saveUi(KEY, { at: now, day: startOfDay(now), episodes });
  return episodes;
}
