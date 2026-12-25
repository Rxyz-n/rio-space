import { useState } from "preact/hooks";

import { Button } from "@/components/ui/button";
import { FloatingBar } from "@/components/ui/floating-bar";
import { Icon } from "@/components/ui/icon";
import { Menu } from "@/components/ui/menu";
import type { Card, Doc, Page, Size } from "@/model/types";
import { redo, undo } from "@/store";
import { addCard, setWidget } from "@/store/actions";
import { SHORTCUTS, shortcutText } from "@/utils/shortcuts";
import { PageColors } from "./page-colors";
import { PageMenu } from "./page-menu";
import { WidgetDialog } from "./widget-dialog";

interface Props {
  pages: Page[];
  /** Id of the page shown. */
  page: string;
  doc: Doc;
  /** The selected card. */
  card: Card | undefined;
  /** Room inside the frame's border. */
  size: Size;
  canUndo: boolean;
  canRedo: boolean;
  onSelect: (id: string) => void;
  onDone: () => void;
  onError: (text: string) => void;
}

export function Toolbar({
  pages,
  page,
  doc,
  card,
  size,
  canUndo,
  canRedo,
  onSelect,
  onDone,
  onError,
}: Props) {
  /** With an empty card selected, a widget goes into that card instead of a new one. */
  const blank = card?.type === "empty" ? card : undefined;
  const widgetLabel = blank ? "Add widget to this card" : "Add widget";
  const [picking, setPicking] = useState(false);
  return (
    <FloatingBar
      role="toolbar"
      aria-label="Edit"
      class="toolbar bottom-4 flex items-center gap-2 p-2 whitespace-nowrap"
    >
      <PageMenu pages={pages} page={page} doc={doc} onError={onError} />
      <span class="h-4 w-px bg-line" />
      <Menu
        label="Add card"
        groups={[
          ...(doc.components.length > 0
            ? [
                {
                  title: "Components",
                  items: doc.components.map((c) => ({
                    key: c.id,
                    text: c.name,
                    onPick: () => onSelect(addCard("empty", doc, size, c)),
                  })),
                },
              ]
            : []),
          {
            items: [
              {
                key: "blank",
                text: "Blank card",
                onPick: () => onSelect(addCard("empty", doc, size)),
              },
            ],
          },
        ]}
      >
        <Icon name="plus" />
        Card
      </Menu>
      <Button label={widgetLabel} onClick={() => setPicking(true)}>
        <Icon name="plus" />
        Widget
      </Button>
      <WidgetDialog
        open={picking}
        title={widgetLabel}
        onClose={() => setPicking(false)}
        onPick={(type) => {
          if (blank) setWidget(blank.id, type);
          else onSelect(addCard(type, doc, size));
        }}
      />
      <PageColors palette={doc.palette} />
      <Button
        disabled={!canUndo}
        onClick={undo}
        title={`Undo (${shortcutText(SHORTCUTS.undo)})`}
        label="Undo"
      >
        <Icon name="undo" />
      </Button>
      <Button
        disabled={!canRedo}
        onClick={redo}
        title={`Redo (${shortcutText(SHORTCUTS.redo)})`}
        label="Redo"
      >
        <Icon name="redo" />
      </Button>
      <Button variant="primary" onClick={onDone}>
        Done
      </Button>
    </FloatingBar>
  );
}
