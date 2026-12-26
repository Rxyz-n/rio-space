import "vanilla-colorful/hex-alpha-color-picker.js";

import type { Ref, TargetedPointerEvent } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

import { FORMATS, joinAlpha, splitAlpha, typedColor } from "@/utils/color";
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
        onPointerDown?: (e: TargetedPointerEvent<HexPicker>) => void;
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
  /** The opacity of a color picked here, unless it has its own. */
  newAlpha: number;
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
  /** A drag on the square or a bar starts: called before its first color, which comes on the press. */
  onDragStart?: () => void;
}

/** What opens from a color field: a square and bars to drag, the color as numbers, and the page's colors. */
export function ColorPicker({
  hex,
  alpha,
  newAlpha,
  auto,
  onAuto,
  format,
  onFormat,
  swatches,
  onChange,
  onAlpha,
  onDragStart,
}: Props) {
  const picker = useRef<HexPicker>(null);
  // The color the picker shows. Given back what it sent, a gray would lose its hue and the hue bar would jump to red.
  const shown = useRef("");
  const key = `${hex}/${Math.round(alpha)}`;
  useEffect(() => {
    if (key !== shown.current) picker.current!.color = joinAlpha(hex, alpha);
    shown.current = key;
  }, [key]);

  // Whether the picker's last move was on the opacity bar. The picker keeps its color as whole numbers of hue, saturation and brightness, so the hex it sends then is a step off the one it was given: only the opacity is taken.
  const alphaMove = useRef(false);
  useEffect(() => {
    const onMove = (e: Event) => {
      alphaMove.current = "a" in (e as CustomEvent<object>).detail;
    };
    // Capture: before the picker sends the new color.
    const root = picker.current!.shadowRoot!;
    root.addEventListener("move", onMove, true);
    return () => root.removeEventListener("move", onMove, true);
  }, []);

  // The numbers as typed, while they still give this hex: a gray's hue, or a step too small to change the hex, isn't lost.
  const [typed, setTyped] = useState({ hex: "", format, numbers: [0] });

  const setHex = (next: string) => onChange(typedColor(next, newAlpha));
  const dropper = window.EyeDropper;
  const numbers =
    format === "hex"
      ? []
      : typed.hex === hex && typed.format === format
        ? typed.numbers
        : FORMATS[format].from(hex);

  return (
    <div class="flex flex-col">
      <div class="relative px-3 pt-3">
        <hex-alpha-color-picker
          ref={picker}
          // Held on the part being dragged, so its end is known.
          onPointerDown={(e) => {
            const part = e.composedPath()[0];
            if (e.button !== 0 || !(part instanceof Element)) return;
            part.setPointerCapture(e.pointerId);
            onDragStart?.();
          }}
          oncolor-changed={(e) => {
            const next = splitAlpha(e.detail.value);
            if (alphaMove.current) {
              shown.current = `${hex}/${Math.round(next.alpha)}`;
              onAlpha(next.alpha);
            } else {
              shown.current = `${next.hex}/${Math.round(alpha)}`;
              setHex(next.hex);
            }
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
              const set = (n: number) => {
                const typedNumbers = numbers.map((m, j) => (j === i ? n : m));
                const next = to(typedNumbers);
                setTyped({ hex: next, format, numbers: typedNumbers });
                // Unchanged: nothing to undo, unless it leaves Auto.
                if (next !== hex || auto) setHex(next);
              };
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
