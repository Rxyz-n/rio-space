import type { ComponentChildren, TargetedPointerEvent } from "preact";

import { clamp } from "@/utils";
import { FieldBox } from "./field-box";
import { FieldInput } from "./field-input";
import { trackPointer } from "./track-pointer";

interface Props {
  /** Full name, for screen readers and the tooltip. */
  label: string;
  /** Short text or icon inside the field; drag it sideways to change the number. */
  tag: ComponentChildren;
  value: number;
  /** It stands for several things with different values: shows "Mixed" until one is set for all of them. Dragging and the arrow keys start from `value`. */
  mixed?: boolean;
  /** Shows "Auto" instead of `value`, from which dragging and the arrow keys start. */
  auto?: boolean;
  /** Set for a number that can be automatic: called when the field is cleared. */
  onAuto?: () => void;
  min?: number;
  max?: number;
  onChange: (n: number) => void;
}

export function NumberField({
  label,
  tag,
  value,
  mixed,
  auto,
  onAuto,
  min = 0,
  max = 1000,
  onChange,
}: Props) {
  const saved = mixed ? "Mixed" : auto ? "Auto" : String(Math.round(value));
  const toRange = (n: number) => clamp(Math.round(n), min, max);
  const scrub = (e: TargetedPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    let last = value;
    trackPointer(e, (ev) => {
      const next = toRange(value + ev.clientX - e.clientX);
      if (next === last) return;
      last = next;
      onChange(next);
    });
  };
  return (
    <FieldBox label={label}>
      <span
        class="scrub flex flex-none items-center cursor-ew-resize touch-none self-stretch px-2 leading-[26px] text-dim select-none"
        onPointerDown={scrub}
      >
        {tag}
      </span>
      <FieldInput
        class="pr-1"
        inputMode="numeric"
        label={label}
        value={saved}
        read={(text) => {
          if (onAuto && /^\s*(auto)?\s*$/i.test(text)) return "Auto";
          const n = parseFloat(text);
          return Number.isFinite(n) ? String(toRange(n)) : null;
        }}
        onCommit={(text) =>
          text === "Auto" ? onAuto!() : onChange(Number(text))
        }
        onKeyDown={(e) => {
          const dir = { ArrowUp: 1, ArrowDown: -1 }[e.key];
          if (!dir) return;
          e.preventDefault();
          const next = toRange(
            (mixed || auto ? value : parseFloat(e.currentTarget.value) || 0) +
              dir * (e.shiftKey ? 10 : 1),
          );
          e.currentTarget.value = String(next);
          // Already at the limit: nothing to undo.
          if (next !== value) onChange(next);
        }}
      />
    </FieldBox>
  );
}
