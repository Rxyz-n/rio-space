import { useLayoutEffect } from "preact/hooks";

import { canMerge } from "@/model/group";
import { freeCards, lockOf } from "@/model/lock";
import { getDoc, redo, undo } from "@/store";
import {
  copy,
  duplicate,
  groupCards,
  moveCards,
  paste,
  remove,
  ungroup,
} from "@/store/actions";
import { ARROWS, isShortcut, SHORTCUTS } from "@/utils/shortcuts";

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
      const cards = getDoc().cards.filter((c) => selected.includes(c.id));
      if (isShortcut(e, SHORTCUTS.back)) {
        // The browser closes it, which is all this press does: also when the focus has left it, e.g. after a field saved on Enter.
        if (document.querySelector("[popover=auto]:popover-open")) return;
        // From a card in a Group, to the Group.
        const group = cards[0]?.group;
        if (group) return onSelect([group]);
        return selected.length ? onSelect([]) : onEditing(false);
      }
      if (isShortcut(e, SHORTCUTS.undo)) return run(undo);
      if (isShortcut(e, SHORTCUTS.redo)) return run(redo);
      // Also when there is nothing to group: in the browser these keys open the find bar.
      if (isShortcut(e, SHORTCUTS.group))
        return run(() => {
          if (canMerge(cards)) onSelect([groupCards(selected)]);
        });
      if (isShortcut(e, SHORTCUTS.ungroup)) return run(() => ungroup(selected));
      const target = e.target as HTMLElement;
      // While typing in the properties panel, Backspace and arrow keys belong to that field, not to the cards.
      if (target.closest(".panel")) return;
      // In a text field, these keys are for its text.
      const typing = target.matches("input");
      if (isShortcut(e, SHORTCUTS.selectAll) && !typing)
        // Of the Group a selected card is in, else of the page. Stickers locked to a card stay out of groups.
        return run(() => {
          const all = freeCards(getDoc().cards, cards[0]?.group);
          onSelect(all.map((c) => c.id));
        });
      if (isShortcut(e, SHORTCUTS.paste) && !typing)
        return run(() => {
          const [card] = cards;
          const isGroup = cards.length === 1 && card.type === "group";
          const ids = paste(isGroup ? card.id : (card?.group ?? null));
          if (ids.length) onSelect(ids);
        });
      if (!cards.length) return;
      const cutting = isShortcut(e, SHORTCUTS.cut);
      if (cutting || isShortcut(e, SHORTCUTS.copy)) {
        // Text selected in the panel is for the browser to copy.
        if (typing || getSelection()?.toString()) return;
        return run(() => {
          copy(selected);
          if (!cutting) return;
          remove(selected);
          onSelect([]);
        });
      }
      if (isShortcut(e, SHORTCUTS.duplicate))
        return run(() => onSelect(duplicate(cards)));
      if (isShortcut(e, SHORTCUTS.delete)) {
        return run(() => {
          remove(selected);
          onSelect([]);
        });
      }
      const dir = ARROWS[e.key];
      if (!dir || !isShortcut(e, SHORTCUTS.nudge)) return;
      const n = e.shiftKey ? 10 : 1;
      // Stickers locked to a card don't move.
      const free = cards.filter((c) => !lockOf(c)).map((c) => c.id);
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
