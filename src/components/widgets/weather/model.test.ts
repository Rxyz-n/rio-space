import { describe, expect, it } from "vitest";

import { HOUR } from "@/utils/date";
import type { Day, Hour } from "./model";
import {
  describeSky,
  parseForecast,
  pickPlace,
  sceneryAt,
  splitCity,
  sunArc,
  upcoming,
} from "./model";

const paris = (admin1: string, country: string, country_code: string) => ({
  name: "Paris",
  latitude: 1,
  longitude: 2,
  admin1,
  country,
  country_code,
});
const results = [
  paris("Île-de-France", "France", "FR"),
  paris("Texas", "United States", "US"),
];

describe("city search", () => {
  it("splits the area from the name", () => {
    expect(splitCity("Hanoi")).toEqual(["Hanoi", ""]);
    expect(splitCity(" Paris , Texas ")).toEqual(["Paris", "Texas"]);
  });

  it("knows the other names of Ho Chi Minh City", () => {
    for (const name of ["Sài Gòn", "Saigon", "TP HCM", "TP.HCM", "hcmc"])
      expect(splitCity(name)).toEqual(["Ho Chi Minh City", ""]);
    expect(splitCity("Saigon, Vietnam")[1]).toBe("Vietnam");
  });

  it("takes a bigger place found in another language, else the first language", () => {
    const place = (name: string, country: string, population?: number) => ({
      results: [{ name, country, population, latitude: 1, longitude: 2 }],
    });
    const village = place("Hà Nội", "Vietnam");
    const capital = place("Hà Nội", "Việt Nam", 8_000_000);
    const pick = (searches: unknown[], area = "") =>
      pickPlace(searches, area)?.fullName;
    expect(pick([village, capital])).toBe("Hà Nội, Việt Nam");
    expect(pick([village, capital], "vietnam")).toBe("Hà Nội, Việt Nam");
    expect(pick([{}, capital])).toBe("Hà Nội, Việt Nam");
    expect(pick([place("London", "UK", 9), place("Luân Đôn", "Anh", 9)])).toBe(
      "London, UK",
    );
  });

  it("takes the first result, or the first one in the area", () => {
    expect(pickPlace([{ results }], "")?.fullName).toBe(
      "Paris, Île-de-France, France",
    );
    expect(pickPlace([{ results }], "texas")?.fullName).toBe(
      "Paris, Texas, United States",
    );
    expect(pickPlace([{ results }], "us")?.fullName).toBe(
      "Paris, Texas, United States",
    );
  });

  it("keeps the time zone, if there is one", () => {
    const [france] = results;
    const timezone = "Europe/Paris";
    const zone = (item: object) => pickPlace([{ results: [item] }], "")?.zone;
    expect(zone({ ...france, timezone })).toBe(timezone);
    expect(zone(france)).toBe("");
  });

  it("returns null when nothing fits or the data is broken", () => {
    expect(pickPlace([{ results }], "Japan")).toBeNull();
    expect(pickPlace([{}], "")).toBeNull();
    expect(pickPlace([{ results: [null, { name: "X" }] }], "")).toBeNull();
  });
});

describe("parseForecast", () => {
  it("reads hours and days, and skips incomplete ones", () => {
    const raw = {
      utc_offset_seconds: 25200,
      hourly: {
        time: [3600, 7200, 10800],
        temperature_2m: [19.7, null, 18],
        weather_code: [3, 3, 61],
        is_day: [1, 1, 0],
      },
      daily: {
        time: [0, 86400],
        temperature_2m_max: [21, 22],
        temperature_2m_min: [15],
        sunrise: [100, 200],
        sunset: [300, 400],
      },
    };
    expect(parseForecast(raw)).toEqual({
      offset: 25_200_000,
      hours: [
        {
          time: 3_600_000,
          temp: 19.7,
          code: 3,
          day: true,
        },
        { time: 10_800_000, temp: 18, code: 61, day: false },
      ],
      days: [{ time: 0, high: 21, low: 15, sunrise: 100_000, sunset: 300_000 }],
    });
  });

  it("returns nothing for broken data", () => {
    expect(parseForecast(null)).toEqual({ offset: 0, hours: [], days: [] });
    expect(parseForecast({ hourly: { time: 5 } }).hours).toEqual([]);
  });
});

describe("upcoming", () => {
  const hours = [0, 1, 2].map(
    (h): Hour => ({
      time: h * HOUR,
      temp: 20 + h,
      code: 0,
      day: h < 2,
    }),
  );
  const day = { time: 0, high: 0, low: 0, sunrise: -5 * HOUR };

  it("puts sunset between the hours and leaves out the past", () => {
    const days = [{ ...day, sunset: 1.5 * HOUR }];
    expect(
      upcoming(hours, days, HOUR / 2).map((m) => [
        m.time / HOUR,
        m.sky,
        m.temp,
      ]),
    ).toEqual([
      [1, "clear", 21],
      [1.5, "sunset", 21],
      [2, "clear", 22],
    ]);
  });

  it("ignores days without sunrise or sunset", () => {
    const days = [{ ...day, sunrise: 1.5 * HOUR, sunset: 1.5 * HOUR }];
    expect(upcoming(hours, days, 0)).toHaveLength(2);
  });
});

it("a landscape has the colors of a low sun, unless clouds hide it", () => {
  const day = { time: 0, high: 0, low: 0 };
  const days = [{ ...day, sunrise: 6 * HOUR, sunset: 18 * HOUR }];
  const at = (hour: number) => sceneryAt("partly", days, hour * HOUR);
  expect([5, 5.8, 6.5, 12, 17.5, 18.2, 19].map(at)).toEqual([
    "partly",
    "sunrise",
    "sunrise",
    "partly",
    "sunset",
    "sunset",
    "partly",
  ]);
  expect(sceneryAt("rain", days, 18 * HOUR)).toBe("rain");
  const polar = [{ ...day, sunrise: 0, sunset: 0 }];
  expect(sceneryAt("clear", polar, 0)).toBe("clear");
});

describe("sunArc", () => {
  const day = (n: number, sunrise: number, sunset: number) => ({
    time: n * 24 * HOUR,
    high: 0,
    low: 0,
    sunrise: (n * 24 + sunrise) * HOUR,
    sunset: (n * 24 + sunset) * HOUR,
  });
  const at = (days: Day[], hour: number) =>
    sunArc(days, hour * HOUR).map((t) => t / HOUR);

  it("goes from sunrise to sunset, and by night from sunset to sunrise", () => {
    const days = [day(0, 6, 18), day(1, 6, 18)];
    expect(at(days, 12)).toEqual([6, 18]);
    expect(at(days, 20)).toEqual([18, 30]);
    // The sunset before the first day, the sunrise after the last one.
    expect(at(days, 2)).toEqual([-6, 6]);
    expect(at(days, 45)).toEqual([42, 54]);
  });

  it("is the whole day where the sun doesn't rise or set", () => {
    expect(at([day(0, 0, 0), day(1, 0, 0)], 30)).toEqual([24, 48]);
  });
});

it("names every kind of sky", () => {
  const skies = [0, 2, 3, 45, 55, 65, 75, 81, 86, 95];
  expect(skies.map((code) => describeSky(code)[0])).toEqual([
    "clear",
    "partly",
    "cloudy",
    "fog",
    "rain",
    "rain",
    "snow",
    "rain",
    "snow",
    "storm",
  ]);
});
