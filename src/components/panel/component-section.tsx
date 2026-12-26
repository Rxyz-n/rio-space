import type { ComponentChildren } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";

import { Button } from "@/components/ui/button";
import type { IconName } from "@/components/ui/icon";
import { Icon } from "@/components/ui/icon";
import { Popover, PopoverItem } from "@/components/ui/popover";
import { Section } from "@/components/ui/section";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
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
  // As in the dialog to add a card.
  const groups = Object.entries({
    "Your components": components.filter((c) => !isBuiltIn(c.id)),
    "Built-in": components.filter((c) => isBuiltIn(c.id)),
  }).filter(([, list]) => list.length > 0);
  const [renaming, setRenaming] = useState(false);
  const name = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (renaming) name.current?.querySelector("input")?.focus();
  }, [renaming]);

  if (!component)
    return (
      <Section
        title="Component"
        action={
          <Actions icon="plus" label="Add component">
            {(close) => (
              <>
                <PopoverItem
                  onClick={() => {
                    close();
                    createComponent(card);
                    setRenaming(true);
                  }}
                >
                  Create component
                </PopoverItem>
                <div class="-mx-1 my-1">
                  <Separator />
                </div>
                {groups.map(([title, list]) => (
                  // biome-ignore lint/a11y/useSemanticElements: a fieldset would need its own look undone
                  <div key={title} role="group" aria-label={title}>
                    <div class="flex h-7 items-center px-2 text-[11px] font-semibold text-dim">
                      {title}
                    </div>
                    {list.map((c) => (
                      <PopoverItem
                        key={c.id}
                        onClick={() => {
                          close();
                          linkCard(card.id, c);
                        }}
                      >
                        {c.name}
                      </PopoverItem>
                    ))}
                  </div>
                ))}
              </>
            )}
          </Actions>
        }
      />
    );

  // The two directions of the gap are one thing to change.
  const changes = own.filter((p) => p !== "gapY" || !own.includes("gapX"));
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
          <Select
            class="min-w-0 flex-1"
            label="Component used by this card"
            value={component.id}
            options={Object.fromEntries(components.map((c) => [c.id, c.name]))}
            groups={Object.fromEntries(
              groups.map(([title, list]) => [title, list.map((c) => c.id)]),
            )}
            onChange={(id) => {
              const next = components.find((c) => c.id === id);
              if (next) linkCard(card.id, next);
            }}
          />
        )}
        <div class="-ml-1 flex-none">
          <Actions icon="more" label="More for this component">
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
                    <span class="text-danger">Delete component</span>
                  </PopoverItem>
                )}
              </>
            )}
          </Actions>
        </div>
      </div>
      <p class="m-0 text-dim">
        {own.length > 0
          ? `${changes.length} ${changes.length === 1 ? "change" : "changes"} on this card`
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

interface ActionsProps {
  icon: IconName;
  label: string;
  /** Receives a function that closes the list. */
  children: (close: () => void) => ComponentChildren;
}

/** An icon button that opens a list of actions. */
const Actions = ({ icon, label, children }: ActionsProps) => (
  <Popover
    label={label}
    trigger={<Icon name={icon} />}
    triggerClass="grid size-7 cursor-pointer place-items-center rounded-md border-0 bg-transparent p-0 text-dim transition-colors hover:bg-field hover:text-ink active:bg-line motion-reduce:transition-none focus-ring"
    class="max-h-[60vh] overflow-y-auto p-1 slim-scrollbar"
  >
    {children}
  </Popover>
);
