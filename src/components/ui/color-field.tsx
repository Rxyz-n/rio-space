import { clsx } from "@/utils";
import { FieldBox } from "./field-box";
import { FieldInput } from "./field-input";

/** Removes the border and padding browsers add around the swatch. */
const SWATCH =
  "[&::-webkit-color-swatch]:rounded [&::-webkit-color-swatch]:border [&::-webkit-color-swatch]:border-solid [&::-webkit-color-swatch]:border-ink/25 [&::-webkit-color-swatch-wrapper]:p-0";

/** Accepts "#rgb", "rgb", "#rrggbb", "rrggbb"; returns "RRGGBB". */
function readHex(text: string): string | null {
  const hex = text.trim().replace(/^#/, "").toUpperCase();
  if (/^[\dA-F]{6}$/.test(hex)) return hex;
  return /^[\dA-F]{3}$/.test(hex) ? [...hex].map((c) => c + c).join("") : null;
}

interface Props {
  label: string;
  value: string;
  /** The different colors, when it stands for several things that don't have the same: shows "Mixed" until one is picked for all of them. */
  mixed?: string[];
  onChange: (c: string) => void;
}

export function ColorField({ label, value, mixed, onChange }: Props) {
  return (
    <FieldBox label={label} class="gap-2 pl-1">
      <input
        type="color"
        class={clsx(
          "size-5 flex-none cursor-pointer rounded border-0 bg-transparent p-0 focus-ring",
          SWATCH,
          mixed &&
            "[&::-webkit-color-swatch]:[background:linear-gradient(135deg,var(--a)_50%,var(--b)_50%)]!",
        )}
        style={mixed && { "--a": mixed[0], "--b": mixed[1] }}
        aria-label={label}
        value={value}
        onInput={(e) => onChange(e.currentTarget.value)}
      />
      <FieldInput
        label={`${label} (hex)`}
        value={mixed ? "Mixed" : value.slice(1).toUpperCase()}
        read={readHex}
        onCommit={(hex) => onChange(`#${hex.toLowerCase()}`)}
      />
    </FieldBox>
  );
}
