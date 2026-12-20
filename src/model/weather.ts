import { obj } from "@/utils";

export type Sky =
  "clear" | "partly" | "cloudy" | "fog" | "rain" | "snow" | "storm";

export interface Place {
  name: string;
  /** With its region and country, e.g. "Paris, Texas, United States". */
  fullName: string;
  lat: number;
  lon: number;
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
  /** Wind speed, km/h. */
  wind: number;
  /** Where the wind comes from, in degrees clockwise from north. */
  from: number;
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

export const HOUR = 3_600_000;

const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Splits "Paris, Texas" into the name to search for and the area that tells it apart. */
export function splitCity(city: string): [name: string, area: string] {
  const [name, ...area] = city.split(",");
  return [name.trim(), area.join(",").trim()];
}

/** The best search result, the first one in `area` if given. Null if there is none. */
export function pickPlace(raw: unknown, area: string): Place | null {
  const wanted = area.toLowerCase();
  for (const item of list(obj(raw).results)) {
    const { name, latitude, longitude, admin1, country, country_code } =
      obj(item);
    if (
      typeof name !== "string" ||
      typeof latitude !== "number" ||
      typeof longitude !== "number"
    )
      continue;
    const areas = [admin1, country, country_code].filter(
      (a) => typeof a === "string",
    );
    if (wanted && !areas.some((a) => a.toLowerCase() === wanted)) continue;
    return {
      name,
      fullName: [name, admin1 !== name && admin1, country]
        .filter((part) => typeof part === "string")
        .join(", "),
      lat: latitude,
      lon: longitude,
    };
  }
  return null;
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
  const winds = numbers(hourly.wind_speed_10m);
  const directions = numbers(hourly.wind_direction_10m);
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
        wind: winds[i],
        from: directions[i],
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

/** Name of a wind on the Beaufort scale, from its speed in km/h. */
export function describeWind(speed: number): string {
  if (speed < 1) return "Calm";
  if (speed < 12) return "Light breeze";
  if (speed < 20) return "Gentle breeze";
  if (speed < 29) return "Moderate breeze";
  if (speed < 39) return "Fresh breeze";
  if (speed < 50) return "Strong breeze";
  if (speed < 89) return "Gale";
  if (speed < 118) return "Storm";
  return "Hurricane";
}

const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
/** Where the wind comes from, from its angle in degrees. */
export const compass = (degrees: number) =>
  COMPASS[Math.round(degrees / 45) % 8];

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
