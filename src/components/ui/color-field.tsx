import { clsx } from "@/utils";
import { FieldBox } from "./field-box";
import { FieldInput } from "./field-input";

/** Removes the border and padding browsers add around the swatch. */
const SWATCH =
  "[&::-webkit-color-swatch]:rounded [&::-webkit-color-swatch]:border [&::-webkit-color-swatch]:border-solid [&::-webkit-color-swatch]:border-ink/25 [&::-webkit-color-swatch-wrapper]:p-0";

/** A dashed, empty box instead of the swatch. */
const NO_SWATCH =
  "outline-1 -outline-offset-1 outline-dashed outline-dim [&::-webkit-color-swatch]:opacity-0";

/** Accepts "#rgb", "rgb", "#rrggbb", "rrggbb"; returns "RRGGBB". */
function readHex(text: string): string | null {
  const hex = text.trim().replace(/^#/, "").toUpperCase();
  if (/^[\dA-F]{6}$/.test(hex)) return hex;
  return /^[\dA-F]{3}$/.test(hex) ? [...hex].map((c) => c + c).join("") : null;
}

interface Props {
  label: string;
  value: string;
  /** Shows "Auto" instead of `value`, from which the color picker starts. */
  auto?: boolean;
  /** Set for a color that can be automatic: called when the field is cleared. */
  onAuto?: () => void;
  onChange: (c: string) => void;
}

export function ColorField({ label, value, auto, onAuto, onChange }: Props) {
  return (
    <FieldBox label={label} class="gap-2 pl-1">
      <input
        type="color"
        class={clsx(
          "size-5 flex-none cursor-pointer rounded border-0 bg-transparent p-0 focus-ring",
          SWATCH,
          auto && NO_SWATCH,
        )}
        aria-label={label}
        value={value}
        onInput={(e) => onChange(e.currentTarget.value)}
      />
      <FieldInput
        label={`${label} (hex)`}
        value={auto ? "Auto" : value.slice(1).toUpperCase()}
        read={(text) =>
          onAuto && /^\s*(auto)?\s*$/i.test(text) ? "Auto" : readHex(text)
        }
        onCommit={(text) =>
          text === "Auto" ? onAuto!() : onChange(`#${text.toLowerCase()}`)
        }
      />
    </FieldBox>
  );
}
