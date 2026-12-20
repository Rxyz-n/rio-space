import { useEffect, useState } from "preact/hooks";

export function useNow(everySecond: boolean) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const period = everySecond ? 1000 : 60_000;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setNow(new Date());
      timer = setTimeout(tick, period - (Date.now() % period));
    };
    tick();
    return () => clearTimeout(timer);
  }, [everySecond]);
  return now;
}
