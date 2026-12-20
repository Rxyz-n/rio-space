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
import type { PartId } from "@/model/parts";
import { hasParts } from "@/model/parts";
import type { Doc } from "@/model/types";
import { getDoc, handleSaveError, setEditing as lockStore } from "@/store";

interface Selection {
  /** Id of the selected card. */
  selected: string | null;
  /** Its parts are being edited, instead of the card as a whole. */
  inspecting: boolean;
  /** The part picked on it. */
  part: PartId | null;
}
const NOTHING: Selection = { selected: null, inspecting: false, part: null };

export function App() {
  const { pages, page, doc, canUndo, canRedo } = useDoc();
  const { W, H } = useWindowSize();
  const scroller = useRef<HTMLDivElement>(null);
  const [editing, setEditingState] = useState(false);
  const [selection, setSelection] = useState(NOTHING);
  const { selected } = selection;
  const select = (id: string | null) =>
    // Pressing the same card again keeps its parts open.
    setSelection((s) => (s.selected === id ? s : { ...NOTHING, selected: id }));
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
  // Undo can bring back another widget, without parts.
  const inspecting = selection.inspecting && !!card && hasParts(card);
  const part = inspecting ? selection.part : null;
  const inspect = (on: boolean) =>
    setSelection((s) => ({ ...s, inspecting: on, part: null }));

  // Or they would open by themselves once the card has parts again.
  useLayoutEffect(() => {
    if (selection.inspecting && !inspecting) inspect(false);
  }, [inspecting]);

  const nudging = useShortcuts({
    editing,
    selected,
    inspecting,
    part,
    onSelect: select,
    onEditing: setEditing,
    onInspectEnd: () => inspect(false),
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
        inspecting={inspecting}
        part={part}
        jumping={nudging || doc === placed}
        scroller={scroller}
        onSelect={select}
        onPick={(id, part, direct) =>
          setSelection((s) =>
            s.inspecting || (direct && part)
              ? { selected: id, inspecting: true, part }
              : s,
          )
        }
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
              inspecting={inspecting}
              part={part}
              onInspect={inspect}
            />
          ) : (
            <FramePanel doc={doc} />
          )}
          <Toolbar
            pages={pages}
            page={page}
            doc={doc}
            card={card}
            W={W}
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
