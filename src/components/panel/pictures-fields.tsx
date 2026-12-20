import { useEffect } from "preact/hooks";

import { Checkbox } from "@/components/ui/checkbox";
import { FileField } from "@/components/ui/file-field";
import { Icon } from "@/components/ui/icon";
import { Select } from "@/components/ui/select";
import { useAddImages } from "@/hooks/use-add-images";
import { useEditedPicture } from "@/hooks/use-edited-picture";
import { useImage } from "@/hooks/use-image";
import { PICTURES_EVERY, PICTURES_LOOKS } from "@/model/constants";
import type { CardData, ImageFill } from "@/model/types";
import { CARD_SIDE } from "@/services/images";
import { addPictures, setData } from "@/store/actions";
import { clsx } from "@/utils";
import { FillItem } from "./fill-item";

interface Props {
  id: string;
  data: CardData["pictures"];
}

/** The look, when the pictures change, and the pictures themselves. */
export function PicturesFields({ id, data }: Props) {
  const { look, images, every, shuffle } = data;
  const { status, busy, add } = useAddImages(CARD_SIDE);
  const [edited, setEdited] = useEditedPicture(id);
  useEffect(() => () => setEdited(""), []);
  const set = (patch: Partial<CardData["pictures"]>, key?: string) =>
    setData(id, patch, key);
  const at = images.findIndex((p) => p.image === edited);
  return (
    <>
      <Select
        label="Look"
        value={look}
        options={PICTURES_LOOKS}
        onChange={(next) => set({ look: next })}
      />
      <Select
        label="When the pictures change"
        value={every}
        options={PICTURES_EVERY}
        onChange={(next) => set({ every: next })}
      />
      <Checkbox
        label="Shuffle"
        checked={shuffle}
        onChange={(next) => set({ shuffle: next })}
      />
      {images.length > 0 && (
        <ul
          class="m-0 grid list-none grid-cols-5 gap-1.5 p-0"
          aria-label="Pictures"
        >
          {images.map((picture, i) => (
            <Thumbnail
              key={picture.image}
              picture={picture}
              label={`Edit picture ${i + 1}`}
              pressed={i === at}
              onClick={() => setEdited(i === at ? "" : picture.image)}
            />
          ))}
        </ul>
      )}
      {images[at] ? (
        <FillItem
          // Keyed so that an image on its way in doesn't replace another picture.
          key={edited}
          fill={images[at]}
          picture={at + 1}
          isTop={at === 0}
          isBottom={at === images.length - 1}
          onChange={(next, key) => {
            if (next.type !== "image") return;
            set({ images: images.with(at, next) }, key && `${edited}.${key}`);
            setEdited(next.image);
          }}
          onMove={(by) =>
            set({
              images: images
                .with(at, images[at - by])
                .with(at - by, images[at]),
            })
          }
          onRemove={() => {
            const rest = images.toSpliced(at, 1);
            set({ images: rest });
            setEdited((rest[at] ?? rest.at(-1))?.image ?? "");
          }}
        />
      ) : (
        images.length > 0 && (
          <p class="m-0 text-dim">Click a picture to edit it.</p>
        )
      )}
      <div class="flex">
        <FileField
          accept="image/*"
          multiple
          disabled={busy}
          onPick={async (files) => {
            const ids = await add(files);
            if (ids.length) addPictures(id, ids);
          }}
        >
          <Icon name="plus" />
          Add pictures
        </FileField>
      </div>
      {status && (
        <p class="m-0 text-dim" role="status">
          {status}
        </p>
      )}
    </>
  );
}

interface ThumbnailProps {
  picture: ImageFill;
  label: string;
  pressed: boolean;
  onClick: () => void;
}

const Thumbnail = ({ picture, label, pressed, onClick }: ThumbnailProps) => {
  const { image, x, y, visible } = picture;
  const url = useImage(image);
  return (
    <li class="aspect-square">
      <button
        type="button"
        class={clsx(
          "relative grid size-full cursor-pointer place-items-center overflow-clip rounded-md border border-solid border-line bg-line/30 p-0 text-ink hover:border-dim active:opacity-80 focus-ring focus-visible:outline-offset-2",
          pressed && "outline-2 outline-accent",
        )}
        title={label}
        aria-label={visible ? label : `${label}, hidden`}
        aria-pressed={pressed}
        onClick={onClick}
      >
        {url && (
          <img
            class={clsx(
              "absolute inset-0 size-full object-cover",
              !visible && "opacity-30",
            )}
            style={{ objectPosition: `${x}% ${y}%` }}
            src={url}
            alt=""
            draggable={false}
          />
        )}
        {!visible && (
          <span class="relative grid">
            <Icon name="eyeOff" />
          </span>
        )}
      </button>
    </li>
  );
};
