import { useState } from "preact/hooks";

import { HexInput, OpacityInput } from "@/components/ui/color-inputs";
import type { ColorFormat } from "@/components/ui/color-picker";
import { ColorPicker } from "@/components/ui/color-picker";
import { FieldBox } from "@/components/ui/field-box";
import { Popover } from "@/components/ui/popover";
import { Swatch } from "@/components/ui/swatch";
import { useDoc } from "@/hooks/use-doc";
import { useUi } from "@/hooks/use-ui";
import { PALETTE_NAMES } from "@/model/constants";
import type { Palette } from "@/model/types";
import { joinAlpha, splitAlpha, withAlpha } from "@/utils/color";

interface PickerProps {
  hex: string;
  alpha: number;
  auto?: boolean;
  onAuto?: () => void;
  onChange: (color: string) => void;
  onAlpha: (alpha: number) => void;
}

/** The picker with the page's colors, and the format last chosen on this machine. */
function PagePicker(props: PickerProps) {
  const { palette } = useDoc().doc;
  const [format, setFormat] = useUi<ColorFormat>("colorFormat", "hex");
  const swatches = Object.fromEntries(
    (Object.keys(PALETTE_NAMES) as (keyof Palette)[]).map((key) => [
      PALETTE_NAMES[key],
      // "": the text color at 70%.
      palette[key] || withAlpha(palette.text, 70),
    ]),
  );
  return (
    <ColorPicker
      {...props}
      format={format}
      onFormat={setFormat}
      swatches={swatches}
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
  // The picker is only made once opened, then kept so it can fade out.
  const [opened, setOpened] = useState(false);
  const { hex, alpha: own } = splitAlpha(value);
  const alpha = opacity ?? own;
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
        onOpen={() => setOpened(true)}
      >
        {() =>
          opened && (
            <PagePicker
              hex={hex}
              alpha={alpha}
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
        onChange={(next) => onChange(joinAlpha(next, alpha))}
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
