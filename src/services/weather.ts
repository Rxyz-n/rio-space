import type { Day, Hour, Place } from "@/components/widgets/weather/model";
import {
  parseForecast,
  pickPlace,
  splitCity,
} from "@/components/widgets/weather/model";
import { HOUR } from "@/utils/date";
import { loadUi, saveUi } from "./platform";

export interface Forecast {
  place: Place;
  /** When it was downloaded, in ms. */
  at: number;
  /** The place's time zone: ms ahead of UTC. */
  offset: number;
  hours: Hour[];
  days: Day[];
}

/** Forecasts by city as typed, shared by all tabs. */
const loadSaved = () => loadUi<Record<string, Forecast>>("weather", {});

/** The last forecast downloaded for a city, maybe an old one. */
export const savedForecast = (city: string): Forecast | undefined =>
  loadSaved()[city];

async function getJson(
  url: string,
  params: Record<string, string>,
): Promise<unknown> {
  const response = await fetch(`${url}?${new URLSearchParams(params)}`);
  if (!response.ok) throw new Error(`Open-Meteo: ${response.status}`);
  return response.json();
}

/** Null if there is no such city. */
export async function findPlace(city: string): Promise<Place | null> {
  const [name, area] = splitCity(city);
  // A search knows a city by its names in one language only: in English, "Hà Nội" is a village.
  const searches = ["en", "vi"].map((language) =>
    getJson("https://geocoding-api.open-meteo.com/v1/search", {
      name,
      count: area ? "100" : "1",
      language,
    }),
  );
  return pickPlace(await Promise.all(searches), area);
}

/** Downloads the next 24 hours, unless the saved ones are recent. Null if there is no such city. */
export async function loadForecast(city: string): Promise<Forecast | null> {
  const saved = savedForecast(city);
  if (saved && Date.now() - saved.at < HOUR / 2) return saved;
  try {
    const place = saved?.place ?? (await findPlace(city));
    if (!place) return null;
    const raw = await getJson("https://api.open-meteo.com/v1/forecast", {
      latitude: String(place.lat),
      longitude: String(place.lon),
      hourly: "temperature_2m,weather_code,is_day",
      daily: "temperature_2m_max,temperature_2m_min,sunrise,sunset",
      forecast_hours: "24",
      forecast_days: "2",
      timeformat: "unixtime",
      timezone: "auto",
    });
    const at = Date.now();
    const forecast = { place, at, ...parseForecast(raw) };
    const recent = Object.entries(loadSaved()).filter(
      ([, f]) => at - f.at < 24 * HOUR,
    );
    saveUi("weather", { ...Object.fromEntries(recent), [city]: forecast });
    return forecast;
  } catch (error) {
    // Offline: the saved hours still tell the weather for now.
    if (saved?.hours.some((h) => Date.now() < h.time + HOUR)) return saved;
    throw error;
  }
}
