import { useLayoutEffect, useState } from "preact/hooks";

import { getDoc, redo, undo } from "@/store";
import { duplicate, nudge, remove } from "@/store/actions";
import { isShortcut, SHORTCUTS } from "@/utils/shortcuts";

interface Options {
  editing: boolean;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onEditing: (on: boolean) => void;
}

/** Runs the keyboard shortcuts, except the panel's own. Returns whether the selected card is being moved with the arrow keys. */
export function useShortcuts({
  editing,
  selected,
  onSelect,
  onEditing,
}: Options) {
  const [nudging, setNudging] = useState(false);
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
      if (isShortcut(e, SHORTCUTS.back))
        return selected ? onSelect(null) : onEditing(false);
      if (isShortcut(e, SHORTCUTS.undo)) return run(undo);
      if (isShortcut(e, SHORTCUTS.redo)) return run(redo);
      const card = getDoc().cards.find((c) => c.id === selected);
      // While typing in the properties panel, Backspace and arrow keys belong to that field, not to the card.
      if (!card || (e.target as HTMLElement).closest(".panel")) return;
      if (isShortcut(e, SHORTCUTS.duplicate))
        return run(() => onSelect(duplicate(card)));
      if (isShortcut(e, SHORTCUTS.delete)) {
        return run(() => {
          remove(card.id);
          onSelect(null);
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
      run(() => {
        setNudging(true);
        nudge(card, dir[0] * n, dir[1] * n);
      });
    };
    const onKeyUp = () => setNudging(false);
    addEventListener("keydown", onKey);
    addEventListener("keyup", onKeyUp);
    return () => {
      removeEventListener("keydown", onKey);
      removeEventListener("keyup", onKeyUp);
      setNudging(false);
    };
  }, [editing, selected]);
  return nudging;
}
