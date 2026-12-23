import { useEffect, useState } from "preact/hooks";

/** What a service downloads, kept up to date: `saved` gives what was saved before, `download` the new one. `failed`: the last download didn't work, so `data` is what was saved before it. */
export function useDownload<T>(saved: () => T, download: () => Promise<T>) {
  const [data, setData] = useState(saved);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const load = async () => {
    setLoading(true);
    try {
      setData(await download());
      setFailed(false);
    } catch {
      setFailed(true);
    }
    setLoading(false);
  };
  useEffect(() => {
    load();
    // The services only download when what they saved is old; also retries after a failure.
    const timer = setInterval(load, 10 * 60_000);
    addEventListener("online", load);
    return () => {
      clearInterval(timer);
      removeEventListener("online", load);
    };
  }, []);
  return { data, loading, failed, load };
}
