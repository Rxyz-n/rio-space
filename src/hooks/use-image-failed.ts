import { useEffect, useState } from "preact/hooks";

/** The address of a picture that couldn't be loaded, e.g. offline; cleared once back online, to try again. */
export function useImageFailed() {
  const [failed, setFailed] = useState("");
  useEffect(() => {
    if (!failed) return;
    const retry = () => setFailed("");
    addEventListener("online", retry);
    return () => removeEventListener("online", retry);
  }, [failed]);
  return [failed, setFailed] as const;
}
