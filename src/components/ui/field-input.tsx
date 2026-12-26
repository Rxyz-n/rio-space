import type { TargetedKeyboardEvent } from "preact";
import { useRef } from "preact/hooks";

import { clsx } from "@/utils";
import { isShortcut, SHORTCUTS } from "@/utils/shortcuts";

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
  inputMode?: "numeric" | "decimal";
  placeholder?: string;
  /** Normalizes the typed text; null if it's invalid, in which case the field reverts. */
  read: (text: string) => string | null;
  /** Receives the text returned by `read`, which the input shows by then. */
  onCommit: (text: string, input: HTMLInputElement) => void;
  onKeyDown?: (e: TargetedKeyboardEvent<HTMLInputElement>) => void;
}

/** The text input inside a FieldBox. Applied on blur or Enter, not while typing; Esc discards the draft. Undo and redo then only change what was typed. */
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
  /** Typed in since it got the focus, or since a key like Up saved a number. */
  const typed = useRef(false);
  return (
    <input
      class={clsx(INPUT, extra)}
      inputMode={inputMode}
      aria-label={label}
      value={value}
      placeholder={placeholder}
      spellcheck={false}
      onFocus={(e) => {
        typed.current = false;
        e.currentTarget.select();
      }}
      onInput={() => {
        typed.current = true;
      }}
      onKeyDown={(e) => {
        const undoing = isShortcut(e, SHORTCUTS.undo);
        if (typed.current && (undoing || isShortcut(e, SHORTCUTS.redo))) {
          // The browser does it, not the page. With nothing left to undo here, it would go on in another field.
          if (undoing && e.currentTarget.value === value) e.preventDefault();
          return e.stopPropagation();
        }
        if (e.key !== "Enter" && e.key !== "Escape") {
          onKeyDown?.(e);
          if (e.defaultPrevented) typed.current = false;
          return;
        }
        e.stopPropagation();
        if (e.key === "Escape") e.currentTarget.value = value;
        e.currentTarget.blur();
      }}
      onBlur={(e) => {
        const text = e.currentTarget.value;
        if (text === value) return;
        const next = read(text) ?? value;
        e.currentTarget.value = next;
        if (next !== value) onCommit(next, e.currentTarget);
      }}
    />
  );
}
