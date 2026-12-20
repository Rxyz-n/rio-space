export interface Shortcut {
  /** `KeyboardEvent.key`, ignoring case. Any of them works; the first one is shown. */
  keys: string[];
  /** Ctrl, or ⌘ on a Mac. Must be up when left out. */
  mod?: boolean;
  /** Must be up when left out. "any": works with or without it. */
  shift?: boolean | "any";
}

/** Every keyboard shortcut. All but `edit` only work in edit mode. Change keys here: the tooltips follow. Several in a list do the same thing; the first one is shown. Keys that belong to one field or menu, like Enter, stay with it. */
export const SHORTCUTS = {
  /** Enters edit mode, or leaves it. */
  edit: { keys: ["e"], mod: true },
  undo: { keys: ["z"], mod: true },
  redo: [
    { keys: ["z"], mod: true, shift: true },
    { keys: ["y"], mod: true },
  ],
  // With Shift it belongs to the browser: the bookmarks bar.
  togglePanel: { keys: ["b"], mod: true },
  /** Goes back from the parts of a card to the card, then deselects it, then leaves edit mode. */
  back: { keys: ["Escape"] },
  cancelDrag: { keys: ["Escape"], shift: "any" },
  duplicate: { keys: ["d"], mod: true },
  /** Hides a part of a card instead, when one is picked. */
  delete: { keys: ["Delete", "Backspace"] },
  /** Farther with Shift. */
  nudge: {
    keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"],
    shift: "any",
  },
} satisfies Record<string, Shortcut | Shortcut[]>;

/** Whether this key press is the shortcut. Never with Alt: Alt+Left and Alt+Right are the browser's back and forward. */
export const isShortcut = (e: KeyboardEvent, shortcut: Shortcut | Shortcut[]) =>
  !e.altKey &&
  [shortcut]
    .flat()
    .some(
      ({ keys, mod = false, shift = false }) =>
        (e.ctrlKey || e.metaKey) === mod &&
        (shift === "any" || e.shiftKey === shift) &&
        keys.some((k) => k.toLowerCase() === e.key.toLowerCase()),
    );

const isMac = navigator.platform.startsWith("Mac");

/** Whether Ctrl is held while clicking, or ⌘ on a Mac, where Ctrl makes it a right click. */
export const modHeld = (e: MouseEvent | KeyboardEvent) =>
  isMac ? e.metaKey : e.ctrlKey;

/** What to show for a shortcut: "Ctrl+Shift+Z", or "⇧⌘Z" on a Mac. */
export function shortcutText(shortcut: Shortcut | Shortcut[], mac = isMac) {
  const { keys, mod, shift } = [shortcut].flat()[0];
  const key = keys[0].length === 1 ? keys[0].toUpperCase() : keys[0];
  const withShift = shift === true;
  return mac
    ? `${withShift ? "⇧" : ""}${mod ? "⌘" : ""}${key}`
    : [mod && "Ctrl", withShift && "Shift", key].filter(Boolean).join("+");
}
