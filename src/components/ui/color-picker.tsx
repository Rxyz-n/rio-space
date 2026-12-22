import "vanilla-colorful/hex-alpha-color-picker.js";

import type { Ref } from "preact";
import { useEffect, useRef } from "preact/hooks";

import { FORMATS, joinAlpha, splitAlpha } from "@/utils/color";
import { HexInput, OpacityInput, WholeInput } from "./color-inputs";
import { FieldBox } from "./field-box";
import { IconButton } from "./icon-button";
import { Select } from "./select";
import { Swatch } from "./swatch";

declare module "preact" {
  namespace JSX {
    interface IntrinsicElements {
      "hex-alpha-color-picker": {
        ref?: Ref<HexPicker>;
        "oncolor-changed"?: (e: CustomEvent<{ value: string }>) => void;
      };
    }
  }
}
/** vanilla-colorful's element: "#rrggbb", or "#rrggbbaa" below 100%. */
interface HexPicker extends HTMLElement {
  color: string;
}

/** Chrome's own, missing from TypeScript's types. */
declare global {
  interface Window {
    EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
  }
}

export type ColorFormat = "hex" | keyof typeof FORMATS;
const FORMAT_NAMES: Record<ColorFormat, string> = {
  hex: "Hex",
  rgb: "RGB",
  hsl: "HSL",
  hsb: "HSB",
};

interface Props {
  /** "#rrggbb". */
  hex: string;
  /** 0–100. */
  alpha: number;
  /** Shows "Auto" instead of the hex. */
  auto?: boolean;
  /** Set for a color that can be automatic: called when the hex is cleared. */
  onAuto?: () => void;
  format: ColorFormat;
  onFormat: (format: ColorFormat) => void;
  /** Colors one click away: name → "#rrggbb" or "#rrggbbaa". */
  swatches: Record<string, string>;
  /** A new color: "#rrggbb", or "#rrggbbaa" below 100%. */
  onChange: (color: string) => void;
  /** A new opacity, same color. */
  onAlpha: (alpha: number) => void;
}

/** What opens from a color field: a square and bars to drag, the color as numbers, and the page's colors. */
export function ColorPicker({
  hex,
  alpha,
  auto,
  onAuto,
  format,
  onFormat,
  swatches,
  onChange,
  onAlpha,
}: Props) {
  const picker = useRef<HexPicker>(null);
  // What the picker last sent. Given back to it, a gray would lose its hue and the hue bar would jump to red.
  const sent = useRef("");
  const key = `${hex}/${Math.round(alpha)}`;
  useEffect(() => {
    if (key !== sent.current) picker.current!.color = joinAlpha(hex, alpha);
  }, [key]);

  const setHex = (next: string) => onChange(joinAlpha(next, alpha));
  const dropper = window.EyeDropper;
  const numbers = format === "hex" ? [] : FORMATS[format].from(hex);

  return (
    <div class="flex flex-col">
      <div class="relative px-3 pt-3">
        <hex-alpha-color-picker
          ref={picker}
          oncolor-changed={(e) => {
            const next = splitAlpha(e.detail.value);
            sent.current = `${next.hex}/${Math.round(next.alpha)}`;
            if (next.hex === hex) onAlpha(next.alpha);
            else onChange(e.detail.value);
          }}
        />
        <div class="absolute bottom-0 left-3 flex h-8 items-center">
          <IconButton
            icon="pipette"
            label="Pick a color on the screen"
            disabled={!dropper}
            onClick={async () => {
              try {
                const { sRGBHex } = await new dropper!().open();
                setHex(sRGBHex.slice(0, 7));
              } catch {
                // Esc cancels it.
              }
            }}
          />
        </div>
      </div>
      <div class="flex gap-2 px-3 pt-2.5">
        <Select
          class="w-17 flex-none"
          label="Color format"
          value={format}
          options={FORMAT_NAMES}
          onChange={onFormat}
        />
        <FieldBox class="overflow-clip">
          {format === "hex" ? (
            <HexInput
              class="px-2"
              label="Hex"
              hex={hex}
              auto={auto}
              onAuto={onAuto}
              onChange={setHex}
            />
          ) : (
            FORMATS[format].names.map((name, i) => {
              const { max, to } = FORMATS[format];
              const set = (n: number) =>
                setHex(to(numbers.map((m, j) => (j === i ? n : m))));
              return (
                <span
                  key={name}
                  class="flex h-full min-w-0 flex-1 border-0 border-line not-first:border-l not-first:border-solid"
                  title={name}
                >
                  <WholeInput
                    class="text-center tabular-nums"
                    label={name}
                    value={numbers[i]}
                    max={max[i]}
                    onChange={set}
                  />
                </span>
              );
            })
          )}
          <OpacityInput label="Opacity (%)" value={alpha} onChange={onAlpha} />
        </FieldBox>
      </div>
      <div class="px-3 pt-2.5 pb-1.5 text-xs text-dim">On this page</div>
      <div class="flex justify-between px-3 pb-3">
        {Object.entries(swatches).map(([name, color]) => (
          <button
            key={name}
            type="button"
            class="cursor-pointer rounded border-0 bg-transparent p-0 transition-transform hover:scale-110 active:scale-95 motion-reduce:transition-none focus-ring outline-offset-2 aria-pressed:shadow-[0_0_0_2px_var(--color-panel),0_0_0_4px_var(--color-accent)]"
            title={name}
            aria-label={`Use the page's ${name} color`}
            aria-pressed={!auto && color === joinAlpha(hex, alpha)}
            onClick={() => onChange(color)}
          >
            <Swatch color={color} class="size-6" />
          </button>
        ))}
      </div>
    </div>
  );
}
