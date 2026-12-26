export interface Shortcut {
  /** `KeyboardEvent.key`, ignoring case. Any of them works; the first one is shown. */
  keys: string[];
  /** Ctrl, or ⌘ on a Mac. Must be up when left out. */
  mod?: boolean;
  /** Must be up when left out. "any": works with or without it. */
  shift?: boolean | "any";
}

/** Which way each arrow key goes: right and down are 1. */
export const ARROWS: Partial<Record<string, [x: number, y: number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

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
  /** Deselects the card, or leaves edit mode when none is selected. */
  back: { keys: ["Escape"] },
  cancelDrag: { keys: ["Escape"], shift: "any" },
  selectAll: { keys: ["a"], mod: true },
  duplicate: { keys: ["d"], mod: true },
  copy: { keys: ["c"], mod: true },
  cut: { keys: ["x"], mod: true },
  /** Also on another page, into the selected Group or the one a selected card is in. */
  paste: { keys: ["v"], mod: true },
  group: { keys: ["g"], mod: true },
  /** Takes the selected cards out of their Group, or every card out of the selected Groups. */
  ungroup: { keys: ["g"], mod: true, shift: true },
  delete: { keys: ["Delete", "Backspace"] },
  /** Farther with Shift. */
  nudge: {
    keys: Object.keys(ARROWS),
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

/** What to show for a shortcut: "Ctrl+Shift+Z", or "⇧⌘Z" on a Mac. */
export function shortcutText(shortcut: Shortcut | Shortcut[], mac = isMac) {
  const { keys, mod, shift } = [shortcut].flat()[0];
  const key = keys[0].length === 1 ? keys[0].toUpperCase() : keys[0];
  const withShift = shift === true;
  return mac
    ? `${withShift ? "⇧" : ""}${mod ? "⌘" : ""}${key}`
    : [mod && "Ctrl", withShift && "Shift", key].filter(Boolean).join("+");
}
