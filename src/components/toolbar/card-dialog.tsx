import { useRef } from "preact/hooks";

import { CardPreview } from "@/components/board/card-preview";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { SearchDialog } from "@/components/ui/search-dialog";
import { componentSize } from "@/model/component";
import { DEFAULT_DATA, isBuiltIn } from "@/model/constants";
import { createCard } from "@/model/templates";
import type { Card, Component, Doc } from "@/model/types";
import { undo } from "@/store";
import { deleteComponent } from "@/store/actions";
import { nameHas } from "@/utils";
import { isShortcut, SHORTCUTS } from "@/utils/shortcuts";

/** The card each component is shown on: a clock needs nothing from the user. Without the date, too small to read here. */
const SAMPLE = {
  ...createCard("clock", { x: 0, y: 0, w: 0, h: 0 }),
  data: { ...DEFAULT_DATA.clock, showDate: false },
} as Card;
/** Largest a card is drawn, px: the rest is room for its shadow. */
const MAX = { w: 164, h: 120 };

interface Props {
  open: boolean;
  doc: Doc;
  onClose: () => void;
  /** Without a component for a blank card. */
  onPick: (component?: Component) => void;
}

/** A dialog to choose what a new card looks like: a component, shown as a card with it, or blank. */
export function CardDialog({ open, doc, onClose, onPick }: Props) {
  /** How many components were just deleted here, for undo: the page's shortcuts don't work in a dialog. */
  const deleted = useRef(0);
  const close = () => {
    deleted.current = 0;
    onClose();
  };
  const toChoice = (c: Component) => (
    <Choice
      key={c.id}
      doc={doc}
      component={c}
      onPick={() => {
        close();
        onPick(c);
      }}
      onDelete={() => {
        deleted.current++;
        deleteComponent(c.id);
      }}
    />
  );
  return (
    <div
      class="contents"
      onKeyDownCapture={(e) => {
        if (!deleted.current || !isShortcut(e, SHORTCUTS.undo)) return;
        e.preventDefault();
        deleted.current--;
        undo();
      }}
      // From then on, undo is for the text.
      onInputCapture={() => {
        deleted.current = 0;
      }}
    >
      <SearchDialog
        open={open}
        title="Add card"
        noun="component"
        grid="grid grid-cols-2 sm:grid-cols-3"
        find={(query) => {
          const named = doc.components.filter((c) => nameHas(c.name, query));
          return [
            {
              title: "Your components",
              choices: named.filter((c) => !isBuiltIn(c.id)).map(toChoice),
            },
            {
              title: "Built-in",
              choices: named.filter((c) => isBuiltIn(c.id)).map(toChoice),
            },
          ];
        }}
        onClose={close}
        footer={
          <div class="flex">
            <Button
              onClick={() => {
                close();
                onPick();
              }}
            >
              <Icon name="plus" />
              Blank card
            </Button>
          </div>
        }
      />
    </div>
  );
}

interface ChoiceProps {
  doc: Doc;
  component: Component;
  onPick: () => void;
  onDelete: () => void;
}

/** A component to choose. The user's own have a button to delete them, under the pointer or with the keyboard. */
function Choice({ doc, component, onPick, onDelete }: ChoiceProps) {
  const { id, name } = component;
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} class="group/choice relative min-w-0">
      <button
        type="button"
        class="block w-full cursor-pointer rounded-lg border-0 bg-transparent p-1.5 text-start transition-colors group-hover/choice:bg-field active:bg-line motion-reduce:transition-none focus-ring"
        title={name}
        onClick={onPick}
      >
        <Preview doc={doc} component={component} />
        <span class="block truncate px-1 pt-1.5 font-semibold">{name}</span>
      </button>
      {!isBuiltIn(id) && (
        <div class="absolute top-3 right-3 rounded-md bg-panel opacity-0 transition-opacity [&_svg]:text-danger group-hover/choice:opacity-100 group-has-focus-visible/choice:opacity-100 motion-reduce:transition-none">
          <IconButton
            icon="trash"
            label={`Delete ${name}`}
            onClick={() => {
              // The focus stays in the dialog, or keys would reach the page: Delete would remove the selected card.
              const { nextElementSibling, previousElementSibling } =
                box.current!;
              const next = nextElementSibling ?? previousElementSibling;
              (
                next?.lastElementChild?.querySelector("button") ??
                box.current!.closest("dialog")!.querySelector("input")!
              ).focus();
              onDelete();
            }}
          />
        </div>
      )}
    </div>
  );
}

/** A card as it would be added with this component, smaller. */
function Preview({ doc, component }: { doc: Doc; component: Component }) {
  const { w, h } = componentSize(component.id, doc.cards);
  return (
    <CardPreview
      doc={doc}
      card={{ ...SAMPLE, w, h, style: component.style }}
      scale={Math.min(1, MAX.w / w, MAX.h / h)}
      height="h-38"
    />
  );
}
