import { useLayoutEffect, useRef, useState } from "preact/hooks";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Popover, PopoverItem } from "@/components/ui/popover";
import { Section } from "@/components/ui/section";
import { Select } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
import type { Part } from "@/model/component";
import { isBuiltIn, MAX_NAME } from "@/model/constants";
import type { Card, Component, Doc } from "@/model/types";
import {
  createComponent,
  deleteComponent,
  linkCard,
  renameComponent,
  resetCard,
  unlinkCard,
  updateComponent,
} from "@/store/actions";

interface Props {
  doc: Doc;
  card: Card;
  /** The one this card follows. */
  component: Component | undefined;
  /** What was changed on this card. */
  own: Part[];
}

/** Picks or creates the component a card follows. What was changed on the card can go back, or go to the component and so to its other cards, like in Figma. */
export function ComponentSection({ doc, card, component, own }: Props) {
  const { components, cards } = doc;
  const [renaming, setRenaming] = useState(false);
  const name = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (renaming) name.current?.querySelector("input")?.focus();
  }, [renaming]);

  const picker = (
    <Select
      class="min-w-0 flex-1"
      label="Component used by this card"
      value={component?.id ?? ""}
      options={{
        ...(!component && { "": "None" }),
        ...Object.fromEntries(components.map((c) => [c.id, c.name])),
      }}
      onChange={(id) => {
        const next = components.find((c) => c.id === id);
        if (next) linkCard(card.id, next);
      }}
    />
  );

  if (!component)
    return (
      <Section title="Component">
        {components.length > 0 && picker}
        <Button
          onClick={() => {
            createComponent(card);
            setRenaming(true);
          }}
        >
          Create component
        </Button>
      </Section>
    );

  const count = cards.filter((c) => c.component === component.id).length;
  return (
    <Section title="Component">
      <div class="flex items-center gap-2">
        <span class="flex-none text-accent">
          <Icon name="component" />
        </span>
        {renaming ? (
          <div
            // Or Preact takes the list's <div> below for this one, and the name loses focus.
            key="name"
            ref={name}
            class="min-w-0 flex-1"
            onFocusOut={() => setRenaming(false)}
          >
            <TextField
              tag="Name"
              label="Component name"
              value={component.name}
              read={(text) => text.trim().slice(0, MAX_NAME) || null}
              onChange={(text) => renameComponent(component.id, text)}
            />
          </div>
        ) : (
          picker
        )}
        {/* biome-ignore lint/a11y/noStaticElementInteractions: only keeps a key from going further */}
        <div
          class="-ml-1 flex-none"
          onKeyDown={(e) => {
            // Esc only closes the list, it doesn't deselect the card.
            if (
              e.key === "Escape" &&
              e.currentTarget.querySelector(":popover-open")
            )
              e.stopPropagation();
          }}
        >
          <Popover
            label="More for this component"
            trigger={<Icon name="more" />}
            triggerClass="grid size-7 cursor-pointer place-items-center rounded-md border-0 bg-transparent p-0 text-dim transition-colors hover:bg-field hover:text-ink active:bg-line motion-reduce:transition-none focus-ring"
            class="p-1"
          >
            {(close) => (
              <>
                <PopoverItem
                  onClick={() => {
                    close();
                    setRenaming(true);
                  }}
                >
                  Rename
                </PopoverItem>
                <PopoverItem
                  onClick={() => {
                    close();
                    unlinkCard(card.id);
                  }}
                >
                  Detach this card
                </PopoverItem>
                {/* The built-in ones are in every layout. */}
                {!isBuiltIn(component.id) && (
                  <PopoverItem
                    onClick={() => {
                      close();
                      deleteComponent(component.id);
                    }}
                  >
                    Delete component
                  </PopoverItem>
                )}
              </>
            )}
          </Popover>
        </div>
      </div>
      <p class="m-0 text-dim">
        {own.length > 0
          ? `${own.length} ${own.length === 1 ? "change" : "changes"} on this card`
          : `Used by ${count} ${count === 1 ? "card" : "cards"}`}
      </p>
      {own.length > 0 && (
        <div class="flex gap-2">
          <Button
            class="flex-1"
            title="Make this card look like its component again"
            onClick={() => resetCard(card.id, component, own)}
          >
            Reset all
          </Button>
          <Button
            class="flex-1"
            title="Give these changes to the component and every card that follows it"
            onClick={() => updateComponent(card)}
          >
            {count === 1 ? "Update component" : `Update ${count} cards`}
          </Button>
        </div>
      )}
    </Section>
  );
}
