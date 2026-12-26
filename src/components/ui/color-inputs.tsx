import { useScrub } from "@/hooks/use-scrub";
import { clamp, clsx } from "@/utils";
import { readHex } from "@/utils/color";
import { arrowStep } from "@/utils/nudge";
import { FieldInput, isAuto } from "./field-input";

interface HexProps {
  label: string;
  /** "#rrggbb". */
  hex: string;
  /** Shows "Auto" instead of the hex. */
  auto?: boolean;
  /** Set for a color that can be automatic: called when the hex is cleared. */
  onAuto?: () => void;
  class?: string;
  /** A new "#rrggbb", or "#rrggbbaa" when typed with its opacity. */
  onChange: (hex: string) => void;
}

/** A color's hex, typed without #, inside a FieldBox. */
export const HexInput = ({
  label,
  hex,
  auto,
  onAuto,
  class: extra,
  onChange,
}: HexProps) => (
  <FieldInput
    class={extra}
    label={label}
    value={auto ? "Auto" : hex.slice(1).toUpperCase()}
    read={(text) => (onAuto && isAuto(text) ? "Auto" : readHex(text))}
    onCommit={(text, input) => {
      if (text === "Auto") return onAuto!();
      // The opacity shows beside it.
      input.value = text.slice(0, 6);
      onChange(`#${text.toLowerCase()}`);
    }}
  />
);

interface WholeProps {
  label: string;
  value: number;
  max: number;
  class?: string;
  onChange: (n: number) => void;
}

/** A whole number from 0 to `max`, inside a FieldBox. Up and Down step it, with Shift by 10, as in NumberField. */
export function WholeInput({
  label,
  value,
  max,
  class: extra,
  onChange,
}: WholeProps) {
  const shown = Math.round(value);
  const toRange = (n: number) => clamp(Math.round(n), 0, max);
  return (
    <FieldInput
      class={extra}
      inputMode="numeric"
      label={label}
      value={String(shown)}
      read={(text) => {
        const n = parseFloat(text);
        return Number.isFinite(n) ? String(toRange(n)) : null;
      }}
      onCommit={(text) => onChange(Number(text))}
      onKeyDown={(e) => {
        const from = parseFloat(e.currentTarget.value) || 0;
        const next = arrowStep(e, from, toRange);
        if (next !== null && next !== shown) onChange(next);
      }}
    />
  );
}

interface OpacityProps {
  label: string;
  /** 0–100. */
  value: number;
  /** Grays the number, as for a color that is Auto. */
  dim?: boolean;
  onChange: (opacity: number) => void;
}

/** The opacity at the end of a color's FieldBox, behind a line. Dragging its % sideways changes it, as the tag of a NumberField. */
export const OpacityInput = ({ label, value, dim, onChange }: OpacityProps) => {
  const startScrub = useScrub(
    Math.round(value),
    (n) => clamp(n, 0, 100),
    onChange,
  );
  return (
    <span
      class="flex h-full w-12 flex-none items-center border-0 border-l border-solid border-line"
      title={label}
    >
      <WholeInput
        class={clsx("text-right tabular-nums", dim && "text-dim")}
        label={label}
        value={value}
        max={100}
        onChange={onChange}
      />
      <span
        class="flex flex-none cursor-ew-resize touch-none items-center self-stretch pr-1.5 pl-1 text-dim select-none"
        onPointerDown={startScrub}
      >
        %
      </span>
    </span>
  );
};
