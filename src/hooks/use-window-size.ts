import { useEffect, useState } from "preact/hooks";

export function useWindowSize() {
  const read = () => ({ W: innerWidth, H: innerHeight });
  const [size, setSize] = useState(read);
  useEffect(() => {
    const fn = () => setSize(read());
    addEventListener("resize", fn);
    return () => removeEventListener("resize", fn);
  }, []);
  return size;
}
