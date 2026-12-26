import type { ComponentChildren } from "preact";

import { useScrub } from "@/hooks/use-scrub";
import { clamp } from "@/utils";
import { arrowStep } from "@/utils/nudge";
import { FieldBox } from "./field-box";
import { FieldInput, isAuto } from "./field-input";

interface Props {
  /** Full name, for screen readers and the tooltip. */
  label: string;
  /** Short text or icon inside the field; drag it sideways to change the number. */
  tag: ComponentChildren;
  value: number;
  /** Shows "Auto" instead of `value`, from which dragging and the arrow keys start. */
  auto?: boolean;
  /** Set for a number that can be automatic: called when the field is cleared. */
  onAuto?: () => void;
  min?: number;
  max?: number;
  /** Keeps one decimal, typed with a point or a comma; whole numbers otherwise. */
  decimal?: boolean;
  onChange: (n: number) => void;
}

export function NumberField({
  label,
  tag,
  value,
  auto,
  onAuto,
  min = 0,
  max = 1000,
  decimal,
  onChange,
}: Props) {
  const parts = decimal ? 10 : 1;
  const rounded = (n: number) => Math.round(n * parts) / parts;
  const saved = auto ? "Auto" : String(rounded(value));
  const toRange = (n: number) => clamp(rounded(n), min, max);
  const parse = (text: string) => parseFloat(text.replace(",", "."));
  const startScrub = useScrub(value, toRange, onChange);
  return (
    <FieldBox label={label}>
      <span
        class="flex flex-none items-center cursor-ew-resize touch-none self-stretch px-2 leading-[26px] text-dim select-none"
        onPointerDown={startScrub}
      >
        {tag}
      </span>
      <FieldInput
        class="pr-1"
        inputMode="numeric"
        label={label}
        value={saved}
        read={(text) => {
          if (onAuto && isAuto(text)) return "Auto";
          const n = parse(text);
          return Number.isFinite(n) ? String(toRange(n)) : null;
        }}
        onCommit={(text) =>
          text === "Auto" ? onAuto!() : onChange(Number(text))
        }
        onKeyDown={(e) => {
          const from = auto ? value : parse(e.currentTarget.value) || 0;
          const next = arrowStep(e, from, toRange);
          // Already at the limit: nothing to undo.
          if (next !== null && next !== value) onChange(next);
        }}
      />
    </FieldBox>
  );
}
