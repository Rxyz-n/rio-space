import { useEffect, useRef } from "preact/hooks";

import { FileField } from "@/components/ui/file-field";
import { useAddImages } from "@/hooks/use-add-images";
import { useImage } from "@/hooks/use-image";
import type { Size } from "@/model/pictures";
import { imageSize } from "@/services/images";

interface Props {
  image: string;
  /** Larger images are made smaller, px. */
  maxSide?: number;
  /** `size`: of the image, px. */
  onChange: (image: string, size: Size) => void;
}

/** Button to pick an image from the computer, with a thumbnail. */
export function ImageField({ image, maxSide, onChange }: Props) {
  const url = useImage(image);
  const { status, add } = useAddImages(maxSide);
  // Large images take a while to process; the result goes to the fill as it is by then, not as it was when picked.
  const latest = useRef<typeof onChange | null>(onChange);
  latest.current = onChange;
  useEffect(
    () => () => {
      latest.current = null;
    },
    [],
  );

  async function pick(files: File[]) {
    const [id] = await add(files);
    if (!id) return;
    const size = await imageSize(id);
    latest.current?.(id, size);
  }
  return (
    <>
      <FileField accept="image/*" onPick={pick}>
        <span
          class="size-5 flex-none rounded border border-line bg-cover bg-center"
          style={{ backgroundImage: url ? `url("${url}")` : "none" }}
        />
        {url ? "Replace" : "Add image"}
      </FileField>
      {status && (
        <p class="order-last col-span-2 m-0 px-2 py-1 text-dim" role="status">
          {status}
        </p>
      )}
    </>
  );
}
