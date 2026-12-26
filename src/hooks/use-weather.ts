import { useEffect, useState } from "preact/hooks";

import type { Forecast } from "@/services/weather";
import { loadForecast, savedForecast } from "@/services/weather";

type Result = Forecast | "loading" | "missing" | "offline";

/** Forecast for a city, kept up to date. "missing": no such city. `loading`: the first download, or one asked for with `retry`, isn't done yet. */
export function useWeather(city: string) {
  const [tries, setTries] = useState(0);
  const [loaded, setLoaded] = useState<{
    city: string;
    tries: number;
    result: Result;
  }>();
  useEffect(() => {
    if (!city) return;
    let active = true;
    const load = async () => {
      const result = await loadForecast(city).then(
        (forecast) => forecast ?? "missing",
        () => "offline" as const,
      );
      if (active) setLoaded({ city, tries, result });
    };
    load();
    // Only downloads when the saved forecast is old; also retries after being offline.
    const timer = setInterval(load, 10 * 60_000);
    addEventListener("online", load);
    return () => {
      active = false;
      clearInterval(timer);
      removeEventListener("online", load);
    };
  }, [city, tries]);
  const known = loaded?.city === city ? loaded : undefined;
  return {
    weather: known?.result ?? savedForecast(city) ?? "loading",
    loading: known?.tries !== tries,
    retry: () => setTries(tries + 1),
  };
}
