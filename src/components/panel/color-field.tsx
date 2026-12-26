import { useState } from "preact/hooks";

import { HexInput, OpacityInput } from "@/components/ui/color-inputs";
import type { ColorFormat } from "@/components/ui/color-picker";
import { ColorPicker } from "@/components/ui/color-picker";
import { FieldBox } from "@/components/ui/field-box";
import { Popover } from "@/components/ui/popover";
import { Swatch } from "@/components/ui/swatch";
import { useDoc } from "@/hooks/use-doc";
import { PALETTE_NAMES } from "@/model/constants";
import type { Palette } from "@/model/types";
import { loadUi, saveUi } from "@/services/platform";
import { holdDrag } from "@/store";
import { joinAlpha, secondaryOf, splitAlpha, typedColor } from "@/utils/color";

interface PickerProps {
  hex: string;
  alpha: number;
  newAlpha: number;
  auto?: boolean;
  onAuto?: () => void;
  onChange: (color: string) => void;
  onAlpha: (alpha: number) => void;
}

/** The picker with the page's colors, and the format last chosen on this machine. */
function PagePicker(props: PickerProps) {
  const { palette } = useDoc().doc;
  // Read on each render, as another field's picker may have changed it.
  const format = loadUi<ColorFormat>("colorFormat", "hex");
  const [, setShown] = useState(format);
  const swatches = Object.fromEntries(
    (Object.keys(PALETTE_NAMES) as (keyof Palette)[]).map((key) => [
      PALETTE_NAMES[key],
      // Only the secondary one can be "".
      secondaryOf(palette[key], palette.text),
    ]),
  );
  return (
    <ColorPicker
      {...props}
      format={format}
      onFormat={(next) => {
        saveUi("colorFormat", next);
        setShown(next);
      }}
      swatches={swatches}
      // One undo step per drag, also when it pauses.
      onDragStart={holdDrag}
    />
  );
}

interface Props {
  label: string;
  /** "#rrggbb", or "#rrggbbaa" when see-through. */
  value: string;
  /** For a color whose opacity is kept apart from it, as in fills and shadows: that opacity, 0–100, with `value` as "#rrggbb". */
  opacity?: number;
  /** With `opacity`: the opacity changed alone. It keeps Auto, as it isn't the color's. */
  onOpacity?: (opacity: number) => void;
  /** Shows "Auto" instead of `value`, from which the color picker starts. */
  auto?: boolean;
  /** Set for a color that can be automatic: called when the hex is cleared. */
  onAuto?: () => void;
  /** "#rrggbb", or "#rrggbbaa" below 100%. With `opacity`, split it with colorAndOpacity. */
  onChange: (c: string) => void;
}

/** A swatch that opens the color picker, the hex, and the opacity. */
export function ColorField({
  label,
  value,
  opacity,
  onOpacity,
  auto,
  onAuto,
  onChange,
}: Props) {
  // The picker is only made once opened, then kept so it can fade out. Counted, so each opening renders it again.
  const [opened, setOpened] = useState(0);
  const { hex, alpha: own } = splitAlpha(value);
  const alpha = opacity ?? own;
  // A color of one's own starts solid, whatever Auto shows.
  const newAlpha = auto && opacity === undefined ? 100 : alpha;
  // Leaves Auto, starting from the color shown, unless the opacity is kept apart.
  const setAlpha = (a: number) =>
    onOpacity ? onOpacity(Math.round(a)) : onChange(joinAlpha(hex, a));

  return (
    <FieldBox label={label} class="pl-1">
      <Popover
        label={label}
        beside
        trigger={<Swatch color={joinAlpha(hex, alpha)} split class="size-5" />}
        triggerClass="flex-none cursor-pointer rounded border-0 bg-transparent p-0 focus-ring outline-offset-1 [&:has(+:popover-open)]:outline-2 [&:has(+:popover-open)]:outline-solid [&:has(+:popover-open)]:outline-accent"
        class="w-60"
        onOpen={() => setOpened((n) => n + 1)}
      >
        {() =>
          opened > 0 && (
            <PagePicker
              hex={hex}
              alpha={alpha}
              newAlpha={newAlpha}
              auto={auto}
              onAuto={onAuto}
              onChange={onChange}
              onAlpha={setAlpha}
            />
          )
        }
      </Popover>
      <HexInput
        class="truncate pl-1.5"
        label={`${label} (hex)`}
        hex={hex}
        auto={auto}
        onAuto={onAuto}
        onChange={(next) => onChange(typedColor(next, newAlpha))}
      />
      <OpacityInput
        label={`${label}: opacity (%)`}
        value={alpha}
        // Changing it leaves Auto.
        dim={auto && !onOpacity}
        onChange={setAlpha}
      />
    </FieldBox>
  );
}
