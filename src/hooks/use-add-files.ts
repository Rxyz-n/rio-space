import { useState } from "preact/hooks";

/** Stores files picked from the computer, with `store`, which throws errors that carry a message to show. `one`: what to say while there is a single file. `status`: what to tell the user, "" when there is nothing to say. */
export function useAddFiles<T>(store: (file: File) => Promise<T>, one: string) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  /** Returns what was stored, without the files that couldn't be. */
  async function add(files: File[]): Promise<T[]> {
    const stored: T[] = [];
    const errors: string[] = [];
    setBusy(true);
    // One at a time: large files take a lot of memory while they are processed.
    for (const [i, file] of files.entries()) {
      setStatus(files.length > 1 ? `Adding ${i + 1} of ${files.length}…` : one);
      try {
        stored.push(await store(file));
      } catch (err) {
        errors.push((err as Error).message);
      }
    }
    setBusy(false);
    const reasons = [...new Set(errors)].join(" ");
    setStatus(
      errors.length && files.length > 1
        ? `${errors.length} of ${files.length} couldn't be added. ${reasons}`
        : reasons,
    );
    return stored;
  }
  return { status, busy, add, clear: () => setStatus("") };
}
