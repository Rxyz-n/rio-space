import { CardPreview } from "@/components/board/card-preview";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SearchDialog } from "@/components/ui/search-dialog";
import { componentSize } from "@/model/component";
import { DEFAULT_DATA, isBuiltIn } from "@/model/constants";
import { createCard } from "@/model/templates";
import type { Card, Component, Doc } from "@/model/types";
import { nameHas } from "@/utils";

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
  const toChoice = (c: Component) => (
    <button
      key={c.id}
      type="button"
      class="min-w-0 cursor-pointer rounded-lg border-0 bg-transparent p-1.5 text-start transition-colors hover:bg-field active:bg-line motion-reduce:transition-none focus-ring"
      title={c.name}
      onClick={() => {
        onClose();
        onPick(c);
      }}
    >
      <Preview doc={doc} component={c} />
      <span class="block truncate px-1 pt-1.5 font-semibold">{c.name}</span>
    </button>
  );
  return (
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
      onClose={onClose}
      footer={
        <div class="flex">
          <Button
            onClick={() => {
              onClose();
              onPick();
            }}
          >
            <Icon name="plus" />
            Blank card
          </Button>
        </div>
      }
    />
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
