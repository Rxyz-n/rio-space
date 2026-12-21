import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";

import { Board } from "@/components/board";
import { CardPanel } from "@/components/panel/card-panel";
import { FramePanel } from "@/components/panel/frame-panel";
import { Toolbar } from "@/components/toolbar";
import { Toast } from "@/components/ui/toast";
import { useDoc } from "@/hooks/use-doc";
import { useShortcuts } from "@/hooks/use-shortcuts";
import { useToast } from "@/hooks/use-toast";
import { useWindowSize } from "@/hooks/use-window-size";
import type { Doc } from "@/model/types";
import { getDoc, handleSaveError, setEditing as lockStore } from "@/store";
import { insideBorder } from "@/utils/style";

export function App() {
  const { pages, page, doc, canUndo, canRedo } = useDoc();
  // Cards are placed inside the frame's border.
  const { W, H } = insideBorder(useWindowSize(), doc.frame.border);
  const scroller = useRef<HTMLDivElement>(null);
  const [editing, setEditingState] = useState(false);
  const [selected, select] = useState<string | null>(null);
  /** The layout as last left by the Position fields; any other change makes a new one. */
  const [placed, setPlaced] = useState<Doc | null>(null);
  const { toast, showError, closeToast } = useToast();

  const setEditing = (on: boolean, id: string | null = null) => {
    lockStore(on);
    setEditingState(on);
    select(id);
  };

  useEffect(
    () => handleSaveError(() => showError("Couldn't save your changes.")),
    [],
  );

  // Opening another page is like pressing Done.
  useLayoutEffect(() => {
    if (editing) setEditing(false);
  }, [page]);

  const card = doc.cards.find((c) => c.id === selected);

  const nudging = useShortcuts({
    editing,
    // Undo can take away the selected card.
    selected: card ? selected : null,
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
        selected={selected}
        jumping={nudging || doc === placed}
        scroller={scroller}
        onSelect={select}
        onHold={(id) => setEditing(true, id)}
      />

      {editing && (
        // Around both, so they only fade in on entering edit mode, not each time another card brings its own panel.
        <div class="transition-opacity duration-150 ease-out motion-reduce:transition-none starting:opacity-0">
          {card ? (
            <CardPanel
              doc={doc}
              card={card}
              onPlace={() => setPlaced(getDoc())}
            />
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
            onSelect={select}
            onDone={() => setEditing(false)}
            onError={showError}
          />
        </div>
      )}

      {toast && <Toast text={toast} onClose={closeToast} />}
    </>
  );
}
