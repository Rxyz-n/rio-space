import { list, obj, plain } from "@/utils";
import { HOUR } from "@/utils/date";

export type Sky =
  "clear" | "partly" | "cloudy" | "fog" | "rain" | "snow" | "storm";

export interface Place {
  name: string;
  /** With its region and country, e.g. "Paris, Texas, United States". */
  fullName: string;
  lat: number;
  lon: number;
  /** Time zone, e.g. "Asia/Tokyo"; "" if unknown. */
  zone: string;
}

export interface Hour {
  /** When it starts, in ms. */
  time: number;
  /** °C. */
  temp: number;
  /** WMO weather code. */
  code: number;
  /** False between sunset and sunrise. */
  day: boolean;
}

/** Times in ms, temperatures in °C. */
export interface Day {
  /** Midnight at the place. */
  time: number;
  high: number;
  low: number;
  sunrise: number;
  sunset: number;
}

const DAY = 24 * HOUR;

/** Names the search doesn't know, or knows as another place. */
const NICKNAMES = ["saigon", "hcmc", "tphcm", "tp.hcm"];

/** Splits "Paris, Texas" into the name to search for and the area that tells it apart. */
export function splitCity(city: string): [name: string, area: string] {
  const [name, ...area] = city.split(",");
  return [
    NICKNAMES.includes(plain(name)) ? "Ho Chi Minh City" : name.trim(),
    area.join(",").trim(),
  ];
}

/** The first search result, or the first one in `area` if given. Null if there is none. */
function firstPlace(raw: unknown, area: string) {
  const wanted = plain(area);
  for (const item of list(obj(raw).results)) {
    const {
      name,
      latitude,
      longitude,
      admin1,
      country,
      country_code,
      timezone,
      population,
    } = obj(item);
    if (
      typeof name !== "string" ||
      typeof latitude !== "number" ||
      typeof longitude !== "number"
    )
      continue;
    const areas = [admin1, country, country_code].filter(
      (a) => typeof a === "string",
    );
    if (wanted && !areas.some((a) => plain(a) === wanted)) continue;
    const place: Place = {
      name,
      fullName: [name, admin1 !== name && admin1, country]
        .filter((part) => typeof part === "string")
        .join(", "),
      lat: latitude,
      lon: longitude,
      zone: typeof timezone === "string" ? timezone : "",
    };
    return {
      place,
      population: typeof population === "number" ? population : 0,
    };
  }
  return null;
}

/** The best result of the same search in several languages: the first language's, unless another one finds a bigger place. Null if there is none. */
export function pickPlace(searches: unknown[], area: string): Place | null {
  const found = searches
    .map((raw) => firstPlace(raw, area))
    .filter((f) => f !== null)
    // Keeps the order of equals.
    .sort((a, b) => b.population - a.population);
  return found[0]?.place ?? null;
}

const numbers = (v: unknown) =>
  list(v).map((n) => (typeof n === "number" ? n : Number.NaN));

/** Reads a forecast from Open-Meteo. Hours and days with missing numbers are skipped. */
export function parseForecast(raw: unknown): {
  offset: number;
  hours: Hour[];
  days: Day[];
} {
  const r = obj(raw);
  const [hourly, daily] = [obj(r.hourly), obj(r.daily)];
  const temps = numbers(hourly.temperature_2m);
  const codes = numbers(hourly.weather_code);
  const light = numbers(hourly.is_day);
  const highs = numbers(daily.temperature_2m_max);
  const lows = numbers(daily.temperature_2m_min);
  const sunrises = numbers(daily.sunrise);
  const sunsets = numbers(daily.sunset);
  // A list can be shorter than the others: past its end, the numbers are missing too.
  const complete = (item: object) =>
    Object.values(item).every((v) => v !== undefined && !Number.isNaN(v));
  return {
    offset:
      typeof r.utc_offset_seconds === "number"
        ? r.utc_offset_seconds * 1000
        : 0,
    hours: numbers(hourly.time)
      .map((time, i) => ({
        time: time * 1000,
        temp: temps[i],
        code: codes[i],
        day: light[i] !== 0,
      }))
      .filter(complete),
    days: numbers(daily.time)
      .map((time, i) => ({
        time: time * 1000,
        high: highs[i],
        low: lows[i],
        sunrise: sunrises[i] * 1000,
        sunset: sunsets[i] * 1000,
      }))
      .filter(complete),
  };
}

/** One column of the forecast: the start of an hour, or the sun rising or setting. */
export interface Moment {
  time: number;
  temp: number;
  sky: Sky | "sunrise" | "sunset";
  name: string;
  day: boolean;
}

/** What comes after `now`, in order. */
export function upcoming(hours: Hour[], days: Day[], now: number): Moment[] {
  const starts = hours.map(({ time, temp, code, day }): Moment => {
    const [sky, name] = describeSky(code);
    return { time, temp, sky, name, day };
  });
  const suns = days
    // Equal when the sun doesn't rise or set that day, near the poles.
    .filter((d) => d.sunrise !== d.sunset)
    .flatMap((d) => [
      { time: d.sunrise, sky: "sunrise" as const, name: "Sunrise" },
      { time: d.sunset, sky: "sunset" as const, name: "Sunset" },
    ])
    .flatMap((sun): Moment[] => {
      const hour = hours.find(
        (h) => h.time < sun.time && sun.time < h.time + HOUR,
      );
      return hour ? [{ ...sun, temp: hour.temp, day: true }] : [];
    });
  return [...starts, ...suns]
    .filter((m) => m.time > now)
    .sort((a, b) => a.time - b.time);
}

/** How long the sky has the colors of a sunrise or a sunset: while the sun is low, and a bit before it rises or after it sets. */
const LOW_SUN = 0.75 * HOUR;
const TWILIGHT = HOUR / 3;

/** The sky of a landscape: the one now, or a sunrise or sunset when the clouds don't hide it. */
export function sceneryAt(sky: Sky, days: Day[], now: number): Moment["sky"] {
  if (sky !== "clear" && sky !== "partly") return sky;
  for (const { sunrise, sunset } of days) {
    // Equal when the sun doesn't rise or set that day.
    if (sunrise === sunset) continue;
    if (now > sunrise - TWILIGHT && now < sunrise + LOW_SUN) return "sunrise";
    if (now > sunset - LOW_SUN && now < sunset + TWILIGHT) return "sunset";
  }
  return sky;
}

/** The arc the sun is on: from sunrise to sunset, or by night from sunset to sunrise. From midnight to midnight where it doesn't rise or set. */
export function sunArc(days: Day[], now: number): [start: number, end: number] {
  const suns = days
    .filter((d) => d.sunrise !== d.sunset)
    .flatMap((d) => [d.sunrise, d.sunset]);
  // The days before and after these have the sun at about the same hours.
  const events = [
    ...suns.slice(0, 2).map((t) => t - DAY),
    ...suns,
    ...suns.slice(-2).map((t) => t + DAY),
  ];
  const next = events.findIndex((t) => t > now);
  if (next > 0) return [events[next - 1], events[next]];
  const midnight = days.findLast((d) => d.time <= now)?.time ?? now;
  return [midnight, midnight + DAY];
}

/** The sky to draw for a WMO weather code, and its name. */
export function describeSky(code: number): [sky: Sky, name: string] {
  if (code === 0) return ["clear", "Clear"];
  if (code === 1) return ["clear", "Mostly clear"];
  if (code === 2) return ["partly", "Partly cloudy"];
  if (code === 45 || code === 48) return ["fog", "Fog"];
  if (code >= 51 && code <= 57) return ["rain", "Drizzle"];
  if (code >= 61 && code <= 67) return ["rain", "Rain"];
  if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    return ["snow", "Snow"];
  if (code >= 80 && code <= 82) return ["rain", "Showers"];
  if (code >= 95) return ["storm", "Thunderstorm"];
  return ["cloudy", "Cloudy"];
}
