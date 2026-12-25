import { useLayoutEffect, useRef, useState } from "preact/hooks";

import { CardSlot } from "@/components/board/card-slot";
import { Fills } from "@/components/board/fills";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { NoneFound, SearchField } from "@/components/ui/search-field";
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

const noop = () => {};

interface Props {
  open: boolean;
  doc: Doc;
  onClose: () => void;
  /** Without a component for a blank card. */
  onPick: (component?: Component) => void;
}

/** A dialog to choose what a new card looks like: a component, shown as a card with it, or blank. */
export function CardDialog({ open, doc, onClose, onPick }: Props) {
  const [query, setQuery] = useState("");
  useLayoutEffect(() => {
    if (open) setQuery("");
  }, [open]);
  // Not drawn until it is needed, then kept, or the cards would be gone while it fades out.
  const opened = useRef(false);
  if (open) opened.current = true;
  const named = doc.components.filter((c) => nameHas(c.name, query));
  const found = [
    { title: "Your components", list: named.filter((c) => !isBuiltIn(c.id)) },
    { title: "Built-in", list: named.filter((c) => isBuiltIn(c.id)) },
  ].filter((g) => g.list.length > 0);
  return (
    <Dialog open={open} title="Add card" width="w-160" onClose={onClose}>
      <SearchField noun="component" value={query} onChange={setQuery} />
      {/* The same height for any number of components, so the dialog doesn't jump while typing. Two rows fit, and a bit of the next one, which shows there is more below. */}
      <div class="-mx-1 mt-2 h-114 max-h-[calc(100vh-200px)] overflow-y-auto p-1 slim-scrollbar">
        {opened.current &&
          found.map((g) => (
            <section key={g.title} class="not-first:mt-3">
              <h3 class="m-0 mb-1 px-1 text-[11px] font-semibold text-dim">
                {g.title}
              </h3>
              <div class="grid grid-cols-2 sm:grid-cols-3">
                {g.list.map((c) => (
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
                    <span class="block truncate px-1 pt-1.5 font-semibold">
                      {c.name}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        {found.length === 0 && (
          <NoneFound noun="component" onReset={() => setQuery("")} />
        )}
      </div>
      <div class="-mx-4 flex border-0 border-t border-solid border-line px-4 pt-3">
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
    </Dialog>
  );
}

/** A card as it would be added with this component, smaller, over the page's background. */
function Preview({ doc, component }: { doc: Doc; component: Component }) {
  const { w, h } = componentSize(component.id, doc.cards);
  const card = { ...SAMPLE, w, h, style: component.style };
  return (
    <div
      class="relative isolate h-38 overflow-clip rounded-md border border-solid border-line"
      inert
    >
      <Fills fills={doc.frame.fills} />
      <div
        class="absolute top-1/2 left-1/2 -translate-1/2"
        style={{
          width: `${w}px`,
          height: `${h}px`,
          scale: `${Math.min(1, MAX.w / w, MAX.h / h)}`,
        }}
      >
        <CardSlot
          card={card}
          rect={card}
          z={0}
          editing={false}
          dragging={false}
          onSelect={noop}
          onDragStart={noop}
          onEdit={noop}
        />
      </div>
    </div>
  );
}
