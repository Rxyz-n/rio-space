import type { TargetedKeyboardEvent } from "preact";

import { clsx } from "@/utils";

/** Whether what was typed asks for Auto: nothing, or the word. */
export const isAuto = (text: string) => /^\s*(auto)?\s*$/i.test(text);

/** Class of a text input inside a FieldBox. */
export const INPUT =
  "w-full min-w-0 border-0 bg-transparent p-0 outline-none selection:bg-accent selection:text-on-accent placeholder:text-dim";

interface Props {
  label: string;
  /** Saved text, shown while the user isn't typing. */
  value: string;
  class?: string;
  inputMode?: "numeric";
  placeholder?: string;
  /** Normalizes the typed text; null if it's invalid, in which case the field reverts. */
  read: (text: string) => string | null;
  /** Receives the text returned by `read`. */
  onCommit: (text: string) => void;
  onKeyDown?: (e: TargetedKeyboardEvent<HTMLInputElement>) => void;
}

/** The text input inside a FieldBox. Applied on blur or Enter, not while typing; Esc discards the draft. */
export function FieldInput({
  label,
  value,
  class: extra = "",
  inputMode,
  placeholder,
  read,
  onCommit,
  onKeyDown,
}: Props) {
  return (
    <input
      class={clsx(INPUT, extra)}
      inputMode={inputMode}
      aria-label={label}
      value={value}
      placeholder={placeholder}
      spellcheck={false}
      onFocus={(e) => e.currentTarget.select()}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== "Escape") return onKeyDown?.(e);
        e.stopPropagation();
        if (e.key === "Escape") e.currentTarget.value = value;
        e.currentTarget.blur();
      }}
      onBlur={(e) => {
        const text = e.currentTarget.value;
        if (text === value) return;
        const next = read(text) ?? value;
        e.currentTarget.value = next;
        if (next !== value) onCommit(next);
      }}
    />
  );
}
