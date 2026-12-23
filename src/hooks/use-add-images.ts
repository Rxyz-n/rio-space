import { useState } from "preact/hooks";

import { addImage } from "@/services/images";

/** Stores images picked from the computer. `status`: what to tell the user, "" when there is nothing to say. See addImage for `maxSide` and `maxBytes`. */
export function useAddImages(maxSide?: number, maxBytes?: number) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  /** Returns the ids of the images stored, without the ones that couldn't be. */
  async function add(files: File[]): Promise<string[]> {
    const ids: string[] = [];
    const errors: string[] = [];
    setBusy(true);
    // One at a time: large photos take a lot of memory while they are processed.
    for (const [i, file] of files.entries()) {
      setStatus(
        files.length > 1
          ? `Adding ${i + 1} of ${files.length}…`
          : "Processing image…",
      );
      try {
        ids.push(await addImage(file, maxSide, maxBytes));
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
    return ids;
  }
  return { status, busy, add, clear: () => setStatus("") };
}
