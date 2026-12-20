import { useEffect, useState } from "preact/hooks";

import { loadGames, savedGames } from "@/services/games";

/** The games being given away, kept up to date. `failed`: the last download didn't work, so `games` is the list saved before it. */
export function useGames() {
  const [games, setGames] = useState(savedGames);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const load = async () => {
    setLoading(true);
    try {
      setGames(await loadGames());
      setFailed(false);
    } catch {
      setFailed(true);
    }
    setLoading(false);
  };
  useEffect(() => {
    load();
    // Only downloads when the saved list is old; also retries after a failure.
    const timer = setInterval(load, 10 * 60_000);
    addEventListener("online", load);
    return () => {
      clearInterval(timer);
      removeEventListener("online", load);
    };
  }, []);
  return { games, loading, failed, load };
}
