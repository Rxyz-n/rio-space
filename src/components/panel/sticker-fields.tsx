import { useState } from "preact/hooks";

import { Icon } from "@/components/ui/icon";
import { Section } from "@/components/ui/section";
import { Separator } from "@/components/ui/separator";
import { useSticker } from "@/hooks/use-sticker";
import { RIO } from "@/model/rio";
import { STICKER_NAMES } from "@/model/stickers";
import type { CardData } from "@/model/types";
import { imageName } from "@/services/images";
import { setData, setSticker } from "@/store/actions";
import { ColorField } from "./color-field";
import { StickerDialog } from "./sticker-dialog";

interface Props {
  id: string;
  data: CardData["sticker"];
}

/** A square that opens the ways to change the sticker, beside the sticker. */
export function StickerFields({ id, data }: Props) {
  const { file, image } = data;
  const [picking, setPicking] = useState(false);
  const sticker = useSticker(data);
  const rio = RIO.get(image);
  const name = rio
    ? `Rio, ${rio.name.toLowerCase()}`
    : image
      ? imageName(image)
      : STICKER_NAMES[file];
  return (
    <>
      <div class="flex gap-2">
        <button
          type="button"
          class="grid size-16 flex-none cursor-pointer place-items-center rounded-md border border-dashed border-dim bg-transparent p-0 text-dim transition-colors hover:bg-line/50 hover:text-ink active:bg-line motion-reduce:transition-none focus-ring"
          aria-haspopup="dialog"
          aria-label="Choose a sticker"
          title="Choose a sticker"
          onClick={() => setPicking(true)}
        >
          <Icon name="plus" />
        </button>
        <img
          class="size-16 flex-none rounded-md border border-solid border-line bg-line/30 object-contain p-1.5"
          src={sticker.url || undefined}
          alt={name}
          title={name}
          draggable={false}
        />
      </div>
      <StickerDialog
        open={picking}
        onClose={() => setPicking(false)}
        data={data}
        onPick={(choice, ratio) => setSticker(id, choice, ratio)}
      />
    </>
  );
}

/** One field for each color of an SVG file, or for each part of Rio, then a separator; nothing for a picture without colors to change. */
export function StickerColors({ id, data }: Props) {
  const { colors } = data;
  const sticker = useSticker(data);
  if (sticker.colors.length === 0) return null;
  return (
    <>
      <Section title="Colors">
        {/* A grid, not the section's flex column, which would shrink the fields below their height. */}
        <div class="grid gap-2">
          {sticker.colors.map(({ name, color: from }, i) => {
            const field = (
              <ColorField
                key={from}
                label={`${name ? `${name} color` : `Color ${i + 1}`}; clear it to go back to ${from}`}
                value={colors[from] ?? from}
                onChange={(to) =>
                  setData(
                    id,
                    { colors: { ...colors, [from]: to } },
                    `color.${from}`,
                  )
                }
                // Back to the file's own.
                onAuto={() => {
                  const { [from]: _, ...rest } = colors;
                  setData(id, { colors: rest });
                }}
              />
            );
            return name ? (
              <div
                key={from}
                class="flex h-7 items-center justify-between gap-2"
              >
                <span class="truncate text-dim">{name}</span>
                <div class="flex w-36 flex-none">{field}</div>
              </div>
            ) : (
              field
            );
          })}
        </div>
      </Section>
      <Separator />
    </>
  );
}
