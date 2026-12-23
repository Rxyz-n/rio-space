import { useState } from "preact/hooks";

import { Icon } from "@/components/ui/icon";
import { NumberField } from "@/components/ui/number-field";
import { useDoc } from "@/hooks/use-doc";
import { useSticker } from "@/hooks/use-sticker";
import { MAX_ROTATE } from "@/model/constants";
import { STICKER_NAMES } from "@/model/stickers";
import type { CardData } from "@/model/types";
import { setData, setSticker } from "@/store/actions";
import { ColorField } from "./color-field";
import { StickerDialog } from "./sticker-dialog";

interface Props {
  id: string;
  data: CardData["sticker"];
}

/** The sticker, which opens the ways to change it; how far it is turned, and one field for each color of an SVG file. */
export function StickerFields({ id, data }: Props) {
  const { file, image, rotate, colors } = data;
  const [picking, setPicking] = useState(false);
  const { cards } = useDoc().doc;
  const sticker = useSticker(data);
  const images = [
    ...new Set(
      cards.flatMap((c) =>
        c.type === "sticker" && c.data.image ? [c.data.image] : [],
      ),
    ),
  ];
  return (
    <>
      <button
        type="button"
        class="flex h-7 w-full min-w-0 cursor-pointer items-center gap-2 rounded-md border border-solid border-line bg-line/30 py-0 pr-1.5 pl-1 text-start text-ink transition-colors hover:bg-line/50 active:bg-line motion-reduce:transition-none focus-ring"
        aria-haspopup="dialog"
        onClick={() => setPicking(true)}
      >
        <img
          class="size-5 flex-none object-contain"
          src={sticker.url || undefined}
          alt=""
          draggable={false}
        />
        <span class="flex-1 truncate">
          {image ? "Your image" : STICKER_NAMES[file]}
        </span>
        <span class="flex-none text-dim">
          <Icon name="right" />
        </span>
      </button>
      <StickerDialog
        open={picking}
        onClose={() => setPicking(false)}
        data={data}
        images={images}
        onPick={(choice, ratio) => setSticker(id, choice, ratio)}
      />
      <NumberField
        tag="Rotate"
        label="Rotate: degrees, clockwise"
        min={-MAX_ROTATE}
        max={MAX_ROTATE}
        value={rotate}
        onChange={(next) => setData(id, { rotate: next }, "rotate")}
      />
      {sticker.colors.length > 0 && (
        <>
          <div class="mt-0.5 flex h-7 items-center text-dim">Colors</div>
          {/* A grid, not the section's flex column, which would shrink the fields below their height. */}
          <div class="grid gap-2">
            {sticker.colors.map((from, i) => (
              <ColorField
                key={from}
                label={`Color ${i + 1}; clear it to go back to ${from}`}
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
            ))}
          </div>
        </>
      )}
    </>
  );
}
