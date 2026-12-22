import { IconButton } from "@/components/ui/icon-button";
import { DEFAULT_PALETTE, PALETTE_NAMES } from "@/model/constants";
import type { Palette } from "@/model/types";
import { setPalette } from "@/store/actions";
import { isEqual } from "@/utils";
import { withAlpha } from "@/utils/color";
import { ColorField } from "./color-field";

const KEYS = Object.keys(PALETTE_NAMES) as (keyof Palette)[];

interface Props {
  palette: Palette;
}

/** Puts every color of the page back to the app's. Only there while one differs, so it also shows that the page has colors of its own. */
export const ResetPalette = ({ palette }: Props) =>
  !isEqual(palette, DEFAULT_PALETTE) && (
    <IconButton
      icon="reset"
      label="Reset colors to default"
      onClick={() => setPalette(DEFAULT_PALETTE)}
    />
  );

/** The page's colors, one row each: its name, then its field. */
export function PaletteFields({ palette }: Props) {
  return (
    <>
      {KEYS.map((key) => {
        const name = PALETTE_NAMES[key];
        // Only the secondary text color can be Auto: the text color at 70%.
        const canAuto = key === "secondary";
        return (
          <div key={key} class="flex h-7 items-center justify-between gap-2">
            <span class="truncate text-dim">{name}</span>
            <div class="flex w-36 flex-none">
              <ColorField
                label={`${name} color${canAuto ? "; clear it for Auto" : ""}`}
                // "": the text color at 70% of its opacity.
                value={palette[key] || withAlpha(palette.text, 70)}
                auto={!palette[key]}
                onAuto={
                  canAuto ? () => setPalette({ secondary: "" }) : undefined
                }
                onChange={(color) => setPalette({ [key]: color }, key)}
              />
            </div>
          </div>
        );
      })}
    </>
  );
}
