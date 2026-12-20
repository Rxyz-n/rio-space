import { useLayoutEffect, useState } from "preact/hooks";

import { getDoc, redo, undo } from "@/store";
import { duplicate, nudge, remove } from "@/store/actions";

interface Options {
  editing: boolean;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onExit: () => void;
}

/** Keyboard shortcuts in edit mode. Returns whether the selected card is being moved with the arrow keys. */
export function useShortcuts({ editing, selected, onSelect, onExit }: Options) {
  const [nudging, setNudging] = useState(false);
  // Layout effect: a key pressed right after selecting a card must see the new selection, not the old one.
  useLayoutEffect(() => {
    if (!editing) return;
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const run = (fn: () => void) => {
        e.preventDefault();
        fn();
      };
      if (key === "escape") return selected ? onSelect(null) : onExit();
      if (mod && key === "z") return run(e.shiftKey ? redo : undo);
      if (mod && key === "y") return run(redo);
      const card = getDoc().cards.find((c) => c.id === selected);
      // While typing in the properties panel, Backspace and arrow keys belong to that field, not to the card.
      if (!card || (e.target as HTMLElement).closest(".panel")) return;
      if (mod && key === "d") return run(() => onSelect(duplicate(card)));
      if (key === "delete" || key === "backspace") {
        return run(() => {
          remove(card.id);
          onSelect(null);
        });
      }
      const dir = {
        arrowleft: [-1, 0],
        arrowright: [1, 0],
        arrowup: [0, -1],
        arrowdown: [0, 1],
      }[key];
      // Alt+Left and Alt+Right belong to the browser: back and forward.
      if (!dir || mod || e.altKey) return;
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
