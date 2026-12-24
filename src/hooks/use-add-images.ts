import { addImage } from "@/services/images";
import { useAddFiles } from "./use-add-files";

/** Stores images picked from the computer; `add` returns their ids. See addImage for `maxSide` and `maxBytes`. */
export const useAddImages = (maxSide?: number, maxBytes?: number) =>
  useAddFiles((file) => addImage(file, maxSide, maxBytes), "Processing image…");
