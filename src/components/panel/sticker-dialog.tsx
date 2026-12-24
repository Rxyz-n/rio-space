import type { ComponentChildren } from "preact";

import { Dialog } from "@/components/ui/dialog";
import { FileField } from "@/components/ui/file-field";
import { Icon } from "@/components/ui/icon";
import { useAddImages } from "@/hooks/use-add-images";
import { useDoc } from "@/hooks/use-doc";
import { recolor, STICKERS } from "@/model/stickers";
import type { CardData } from "@/model/types";
import { imageSize, imageUrl, STICKER_BYTES } from "@/services/images";

type Picked = Pick<CardData["sticker"], "file" | "image">;

interface Props {
  open: boolean;
  onClose: () => void;
  data: CardData["sticker"];
  /** `ratio`: the sticker's width divided by its height. */
  onPick: (choice: Picked, ratio: number) => void;
}

/** The faces, whose files are named face-*, apart from the other stickers. */
const GROUPS = [
  {
    title: "Stickers",
    stickers: STICKERS.filter((s) => !s.id.startsWith("face-")),
  },
  {
    title: "Faces",
    stickers: STICKERS.filter((s) => s.id.startsWith("face-")),
  },
];

/** The app's stickers, the images from the computer the page's stickers use, and a button to add one. */
export function StickerDialog({ open, onClose, data, onPick }: Props) {
  const { cards } = useDoc().doc;
  const images = [
    ...new Set(
      cards.flatMap((c) =>
        c.type === "sticker" && c.data.image ? [c.data.image] : [],
      ),
    ),
  ];
  const { status, busy, add, clear } = useAddImages(undefined, STICKER_BYTES);
  const close = () => {
    clear();
    onClose();
  };
  const pick = (choice: Picked, ratio: number) => {
    close();
    // Already on the card: its shape stays as it is.
    if (choice.file !== data.file || choice.image !== data.image)
      onPick(choice, ratio);
  };
  const pickImage = async (image: string) => {
    const { w, h } = await imageSize(image);
    pick({ file: data.file, image }, w && h ? w / h : 1);
  };
  return (
    <Dialog open={open} title="Choose a sticker" width="w-140" onClose={close}>
      {GROUPS.map(({ title, stickers }) => (
        <Group key={title} title={title}>
          {stickers.map((s) => (
            <Choice
              key={s.id}
              name={s.name}
              url={recolor(s.svg, {})}
              pressed={!data.image && data.file === s.id}
              onClick={() => pick({ file: s.id, image: "" }, s.ratio)}
            />
          ))}
        </Group>
      ))}
      {images.length > 0 && (
        <Group title="Your images">
          {images.map((image) => (
            <Choice
              key={image}
              name="Your image"
              url={imageUrl(image)}
              pressed={data.image === image}
              onClick={() => pickImage(image)}
            />
          ))}
        </Group>
      )}
      <div class="mt-3 flex">
        <FileField
          accept="image/*"
          disabled={busy}
          onPick={async (files) => {
            const [image] = await add(files);
            if (image) await pickImage(image);
          }}
        >
          <Icon name="image" />
          Upload image
        </FileField>
      </div>
      <p class="m-0 mt-2 text-dim" role="status">
        {status ||
          `A PNG, WebP, GIF or SVG with a see-through background, up to ${STICKER_BYTES / 1000} KB. Colors can be changed only in an SVG.`}
      </p>
    </Dialog>
  );
}

interface GroupProps {
  title: string;
  children: ComponentChildren;
}

const Group = ({ title, children }: GroupProps) => (
  <section class="not-first:mt-3">
    <h3 class="m-0 mb-1 px-1 text-[11px] font-semibold text-dim">{title}</h3>
    <div class="grid grid-cols-6 gap-1">{children}</div>
  </section>
);

interface ChoiceProps {
  name: string;
  url: string;
  pressed: boolean;
  onClick: () => void;
}

/** Light checks, as under a see-through image: dark lines with nothing filled in (the faces) and cream shapes both show on them. */
const CHECKS =
  "repeating-conic-gradient(#e6e7eb 0 25%, #cfd1d7 0 50%) 0 0 / 12px 12px";

/** One sticker: its picture on checks, then its name. */
const Choice = ({ name, url, pressed, onClick }: ChoiceProps) => (
  <button
    type="button"
    class="grid min-w-0 cursor-pointer justify-items-center gap-1.5 rounded-lg border-0 bg-transparent px-1 py-2.5 transition-colors hover:bg-field active:bg-line aria-pressed:bg-field aria-pressed:text-accent motion-reduce:transition-none focus-ring"
    aria-pressed={pressed}
    onClick={onClick}
  >
    <span
      class="grid size-12 place-items-center rounded-md"
      style={{ background: CHECKS }}
    >
      <img
        class="size-10 object-contain"
        src={url || undefined}
        alt=""
        draggable={false}
      />
    </span>
    <span class="max-w-full truncate text-[11px]">{name}</span>
  </button>
);
