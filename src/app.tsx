import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";

import { Board } from "@/components/board";
import { CardPanel } from "@/components/panel/card-panel";
import { FramePanel } from "@/components/panel/frame-panel";
import { GroupPanel } from "@/components/panel/group-panel";
import { Toolbar } from "@/components/toolbar";
import { Toast } from "@/components/ui/toast";
import { useDoc } from "@/hooks/use-doc";
import { useShortcuts } from "@/hooks/use-shortcuts";
import { useWindowSize } from "@/hooks/use-window-size";
import { handleSaveError, setEditing as lockStore } from "@/store";
import { insideBorder } from "@/utils/style";

export function App() {
  const { pages, page, doc, canUndo, canRedo } = useDoc();
  // Cards are placed inside the frame's border.
  const { W, H } = insideBorder(useWindowSize(), doc.frame.borders);
  const scroller = useRef<HTMLDivElement>(null);
  const [editing, setEditingState] = useState(false);
  const [selected, select] = useState<string[]>([]);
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

  // Opening another page is like pressing Done.
  useLayoutEffect(() => {
    if (editing) setEditing(false);
  }, [page]);

  // Undo can take away selected cards.
  const chosen = doc.cards.filter((c) => selected.includes(c.id));
  const ids = chosen.map((c) => c.id);
  const card = chosen.length === 1 ? chosen[0] : undefined;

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
        onSelect={select}
        onHold={(id) => setEditing(true, id)}
      />

      {editing && (
        // Around both, so they only fade in on entering edit mode, not each time another card brings its own panel.
        <div class="transition-opacity duration-150 ease-out motion-reduce:transition-none starting:opacity-0">
          {card ? (
            <CardPanel doc={doc} card={card} />
          ) : chosen.length > 1 ? (
            <GroupPanel cards={chosen} />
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

      {toast && <Toast text={toast} onClose={() => showError("")} />}
    </>
  );
}
