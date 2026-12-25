import { describe, expect, it } from "vitest";

import { DEFAULT_DATA } from "@/model/constants";
import {
  dayStart,
  daysFrom,
  isFinale,
  isNew,
  leftText,
  parseEpisodes,
  passes,
  ringFill,
  upcoming,
} from "./model";

const show = (media: object, rest: object = {}) => ({
  airingAt: 1_798_077_600,
  episode: 12,
  ...rest,
  media: {
    id: 7,
    isAdult: false,
    episodes: 12,
    title: { english: "Romelia War Chronicle", romaji: "Romelia Senki" },
    coverImage: { large: "https://s4.anilist.co/cover.jpg" },
    bannerImage: null,
    siteUrl: "https://anilist.co/anime/7",
    countryOfOrigin: "JP",
    format: "TV",
    popularity: 12_000,
    ...media,
  },
});
const page = (...items: unknown[]) => ({ Page: { airingSchedules: items } });

describe("parseEpisodes", () => {
  it("reads an episode", () => {
    expect(parseEpisodes(page(show({})))).toEqual([
      {
        id: 7,
        at: 1_798_077_600_000,
        ep: 12,
        total: 12,
        title: "Romelia War Chronicle",
        cover: "https://s4.anilist.co/cover.jpg",
        banner: "",
        url: "https://anilist.co/anime/7",
        country: "JP",
        format: "tv",
        fans: 12_000,
      },
    ]);
  });

  it("puts unknown countries and formats under Other", () => {
    const [e] = parseEpisodes(
      page(show({ countryOfOrigin: "TW", format: "MOVIE", popularity: null })),
    );
    expect([e.country, e.format, e.fans]).toEqual(["other", "other", 0]);
  });

  it("falls back to romaji, and to 0 episodes when they aren't known", () => {
    const [e] = parseEpisodes(
      page(show({ title: { english: null, romaji: "Koori" }, episodes: null })),
    );
    expect(e.title).toBe("Koori");
    expect(e.total).toBe(0);
  });

  it("leaves out shows for adults, and broken ones", () => {
    expect(
      parseEpisodes(
        page(
          show({ isAdult: true }),
          show({ isAdult: null }),
          show({ title: {} }),
          show({ siteUrl: "javascript:alert(1)" }),
          show({}, { episode: "12" }),
          "junk",
        ),
      ),
    ).toEqual([]);
    expect(parseEpisodes(null)).toEqual([]);
  });
});

describe("passes", () => {
  const e = parseEpisodes(page(show({})))[0];
  const all = DEFAULT_DATA.airing;

  it("lets everything through by default", () => {
    expect(passes({ ...e, country: "other", fans: 0 }, all)).toBe(true);
  });

  it("keeps the countries, formats and fans chosen", () => {
    expect(passes(e, { ...all, countries: ["CN"] })).toBe(false);
    expect(passes(e, { ...all, formats: ["web", "short"] })).toBe(false);
    expect(passes(e, { ...all, fans: "5k" })).toBe(true);
    expect(passes(e, { ...all, fans: "20k" })).toBe(false);
  });
});

describe("episodes", () => {
  const at = new Date(2026, 11, 19, 19, 0).getTime();
  const now = new Date(2026, 11, 19, 18, 40).getTime();

  it("knows a finale only when the number of episodes is known", () => {
    const e = parseEpisodes(page(show({})))[0];
    expect(isFinale(e)).toBe(true);
    expect(isFinale({ ...e, total: 0 })).toBe(false);
    expect(isNew({ ...e, ep: 1 })).toBe(true);
  });

  it("counts days on the computer's clock", () => {
    expect(daysFrom(now, at)).toBe(0);
    expect(daysFrom(now, new Date(2026, 11, 20, 0, 30).getTime())).toBe(1);
    expect(dayStart(now, 7)).toBe(new Date(2026, 11, 26).getTime());
  });

  it("keeps the episodes to come, soonest first", () => {
    const e = parseEpisodes(page(show({})))[0];
    const list = [
      { ...e, at: at + 60_000 },
      { ...e, at: now - 1 },
      { ...e, at },
    ];
    expect(upcoming(list, now).map((x) => x.at)).toEqual([at, at + 60_000]);
  });

  it("writes the time left", () => {
    expect(leftText(now, at)).toBe("20m");
    expect(leftText(now, now + 1000)).toBe("1m");
    expect(leftText(now, now + 5.5 * 3_600_000)).toBe("5h");
    expect(leftText(now, now + 50 * 3_600_000)).toBe("2d");
  });

  it("fills the ring over the last hour", () => {
    expect(ringFill(now, now + 2 * 3_600_000)).toBe(0);
    expect(ringFill(now, now + 1_800_000)).toBe(0.5);
    expect(ringFill(now, now)).toBe(1);
  });
});
