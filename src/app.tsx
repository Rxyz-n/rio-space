import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";

import { Board } from "@/components/board";
import { CardPanel } from "@/components/panel/card-panel";
import { FramePanel } from "@/components/panel/frame-panel";
import { GroupPanel } from "@/components/panel/group-panel";
import { Toolbar } from "@/components/toolbar";
import { FloatingBar } from "@/components/ui/floating-bar";
import { IconButton } from "@/components/ui/icon-button";
import { Toast } from "@/components/ui/toast";
import { useDoc } from "@/hooks/use-doc";
import { useShortcuts } from "@/hooks/use-shortcuts";
import { useWindowSize } from "@/hooks/use-window-size";
import { handleSaveError, setEditing as lockStore } from "@/store";
import { lockSticker } from "@/store/actions";
import { isShortcut, SHORTCUTS } from "@/utils/shortcuts";
import { insideBorder } from "@/utils/style";

export function App() {
  const { pages, page, doc, canUndo, canRedo } = useDoc();
  // Cards are placed inside the frame's border.
  const { W, H } = insideBorder(useWindowSize(), doc.frame.borders);
  const scroller = useRef<HTMLDivElement>(null);
  const [editing, setEditingState] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  /** The sticker for which a card to lock to is being chosen. */
  const [locking, setLocking] = useState<string | null>(null);
  /** A card pointed out from the panel. */
  const [marked, mark] = useState<string | null>(null);
  const select = (ids: string[]) => {
    setSelected(ids);
    setLocking(null);
    mark(null);
  };
  // One short error message, which stays until the user closes it.
  const [toast, showError] = useState("");

  const setEditing = (on: boolean, id: string | null = null) => {
    lockStore(on);
    setEditingState(on);
    select(id ? [id] : []);
  };

  useEffect(
    () => handleSaveError(() => showError("Couldn't save your changes.")),
    [],
  );

  // Opening another page is like pressing Done, unless it has no cards yet: there is nothing to do there but add some.
  useLayoutEffect(() => {
    if (editing) setEditing(!doc.cards.length);
  }, [page]);

  // Undo can take away selected cards.
  const found = doc.cards.filter((c) => selected.includes(c.id));
  // Or put some of them in a Group, or out of it: only cards in one place are selected together.
  const chosen = found.filter((c) => c.group === found[0].group);
  const ids = chosen.map((c) => c.id);
  const card = chosen.length === 1 ? chosen[0] : undefined;
  const lockingNow = editing && card?.id === locking ? locking : null;

  // Esc stops choosing a card to lock to, before it would clear the selection.
  useEffect(() => {
    if (!lockingNow) return;
    const onKey = (e: KeyboardEvent) => {
      if (!isShortcut(e, SHORTCUTS.back)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setLocking(null);
    };
    addEventListener("keydown", onKey, true);
    return () => removeEventListener("keydown", onKey, true);
  }, [lockingNow]);

  useShortcuts({
    editing,
    selected: ids,
    onSelect: select,
    onEditing: setEditing,
  });

  return (
    <>
      <Board
        // A new page starts at its top, with its own background coming up.
        key={page}
        doc={doc}
        W={W}
        H={H}
        editing={editing}
        selected={ids}
        scroller={scroller}
        marked={marked}
        locking={lockingNow}
        onSelect={select}
        onEdit={(id) => setEditing(true, id)}
        onLock={(to) => {
          lockSticker(lockingNow!, to);
          setLocking(null);
        }}
      />

      {editing && (
        // Around both, so they only fade in on entering edit mode, not each time another card brings its own panel.
        <div class="transition-opacity duration-150 ease-out motion-reduce:transition-none starting:opacity-0">
          {card ? (
            <CardPanel
              doc={doc}
              card={card}
              locking={!!lockingNow}
              onLock={() => setLocking(lockingNow ? null : card.id)}
              onMark={mark}
            />
          ) : chosen.length > 1 ? (
            <GroupPanel cards={chosen} onSelect={select} />
          ) : (
            <FramePanel doc={doc} />
          )}
          <Toolbar
            pages={pages}
            page={page}
            doc={doc}
            card={card}
            size={{ W, H }}
            canUndo={canUndo}
            canRedo={canRedo}
            onSelect={(id) => select([id])}
            onDone={() => setEditing(false)}
            onError={showError}
          />
        </div>
      )}

      {lockingNow && (
        <FloatingBar
          role="status"
          class="rise-in top-4 flex items-center gap-2 py-1.5 pr-1.5 pl-3.5"
        >
          Click the card to lock to, Esc to cancel
          <IconButton
            icon="close"
            label="Cancel"
            onClick={() => setLocking(null)}
          />
        </FloatingBar>
      )}

      {toast && <Toast text={toast} onClose={() => showError("")} />}
    </>
  );
}
