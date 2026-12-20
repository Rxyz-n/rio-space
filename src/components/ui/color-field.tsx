import { clsx } from "@/utils";
import { FieldBox } from "./field-box";
import { FieldInput } from "./field-input";
import { Icon } from "./icon";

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
  onChange: (c: string) => void;
  /** Set for a color that can be left out: adds a button that removes it. */
  onDelete?: () => void;
}

export function ColorField({ label, value, onChange, onDelete }: Props) {
  return (
    <FieldBox label={label} class="gap-2 pl-1">
      <input
        type="color"
        class={clsx(
          "size-5 flex-none cursor-pointer rounded border-0 bg-transparent p-0 focus-ring",
          SWATCH,
        )}
        aria-label={label}
        value={value}
        onInput={(e) => onChange(e.currentTarget.value)}
      />
      <FieldInput
        label={`${label} (hex)`}
        value={value.slice(1).toUpperCase()}
        read={readHex}
        onCommit={(hex) => onChange(`#${hex.toLowerCase()}`)}
      />
      {onDelete && (
        <button
          type="button"
          class="-ml-2 grid h-full w-6 flex-none cursor-pointer place-items-center rounded-r-md border-0 bg-transparent p-0 text-dim focus-ring hover:bg-field hover:text-ink active:bg-line [&>svg]:size-3.5"
          aria-label={`Delete ${label.toLowerCase()}`}
          title={`Delete ${label.toLowerCase()}`}
          onClick={onDelete}
        >
          <Icon name="minus" />
        </button>
      )}
    </FieldBox>
  );
}
