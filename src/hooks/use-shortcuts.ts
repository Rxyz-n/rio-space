import { useLayoutEffect } from "preact/hooks";

import { freeCards } from "@/model/lock";
import { getDoc, redo, undo } from "@/store";
import { duplicate, moveCards, remove } from "@/store/actions";
import { isShortcut, SHORTCUTS } from "@/utils/shortcuts";

interface Options {
  editing: boolean;
  selected: string[];
  onSelect: (ids: string[]) => void;
  onEditing: (on: boolean) => void;
}

/** Runs the keyboard shortcuts, except the panel's own. */
export function useShortcuts({
  editing,
  selected,
  onSelect,
  onEditing,
}: Options) {
  // Layout effect: a key pressed right after selecting a card must see the new selection, not the old one.
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const run = (fn: () => void) => {
        e.preventDefault();
        fn();
      };
      if (isShortcut(e, SHORTCUTS.edit))
        return run(() => {
          if (e.repeat) return;
          // A field being typed in saves when it loses the focus.
          if (document.activeElement instanceof HTMLElement)
            document.activeElement.blur();
          onEditing(!editing);
        });
      if (!editing) return;
      if (isShortcut(e, SHORTCUTS.back)) {
        // The browser closes it, which is all this press does: also when the focus has left it, e.g. after a field saved on Enter.
        if (document.querySelector("[popover=auto]:popover-open")) return;
        return selected.length ? onSelect([]) : onEditing(false);
      }
      if (isShortcut(e, SHORTCUTS.undo)) return run(undo);
      if (isShortcut(e, SHORTCUTS.redo)) return run(redo);
      const target = e.target as HTMLElement;
      // While typing in the properties panel, Backspace and arrow keys belong to that field, not to the cards.
      if (target.closest(".panel")) return;
      // In a text field, Ctrl+A selects its text.
      if (isShortcut(e, SHORTCUTS.selectAll) && !target.matches("input"))
        // Stickers locked to a card stay out of groups.
        return run(() => onSelect(freeCards(getDoc().cards).map((c) => c.id)));
      const cards = getDoc().cards.filter((c) => selected.includes(c.id));
      if (!cards.length) return;
      if (isShortcut(e, SHORTCUTS.duplicate))
        return run(() => onSelect(duplicate(cards)));
      if (isShortcut(e, SHORTCUTS.delete)) {
        return run(() => {
          remove(selected);
          onSelect([]);
        });
      }
      const dir = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      }[e.key];
      if (!dir || !isShortcut(e, SHORTCUTS.nudge)) return;
      const n = e.shiftKey ? 10 : 1;
      // Stickers locked to a card don't move.
      const free = freeCards(cards).map((c) => c.id);
      if (!free.length) return run(() => {});
      run(() =>
        moveCards(
          free,
          ({ x, y }) => ({ x: x + dir[0] * n, y: y + dir[1] * n }),
          "nudge",
        ),
      );
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [editing, selected]);
}
