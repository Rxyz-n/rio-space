import { useState } from "preact/hooks";

import { ColorField } from "@/components/ui/color-field";
import { FieldGrid } from "@/components/ui/field-grid";
import { FieldGroup } from "@/components/ui/field-group";
import { IconButton } from "@/components/ui/icon-button";
import { NumberField } from "@/components/ui/number-field";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { TextField } from "@/components/ui/text-field";
import {
  MARQUEE_DIRECTIONS,
  MARQUEE_SLANTS,
  MAX_MARQUEE_SPEED,
  MAX_OUTLINE,
  newPhrase,
} from "@/model/constants";
import type { CardData, MarqueePhrase, Style } from "@/model/types";
import { setData } from "@/store/actions";
import { clsx, newId } from "@/utils";

interface Props {
  id: string;
  data: CardData["marquee"];
  /** The card's text style, which phrases follow where they have no look of their own. */
  text: Style["text"];
}

/** How the words run, and the phrases: like pictures, one of them is edited at a time, below the list. */
export function MarqueeFields({ id, data, text }: Props) {
  const { phrases, separator, speed, direction, slant } = data;
  const [edited, setEdited] = useState("");
  const set = (patch: Partial<CardData["marquee"]>, key?: string) =>
    setData(id, patch, key);
  // -1 when none is edited, also when undo took it away.
  const at = phrases.findIndex((p) => p.id === edited);
  const phrase = phrases[at];
  const change = (patch: Partial<MarqueePhrase>, key?: string) =>
    set(
      { phrases: phrases.with(at, { ...phrase, ...patch }) },
      key && `${phrase.id}.${key}`,
    );
  const move = (by: 1 | -1) =>
    set({ phrases: phrases.with(at, phrases[at + by]).with(at + by, phrase) });
  return (
    <>
      <FieldGrid>
        <NumberField
          tag="Speed"
          label="Speed: px a second"
          min={1}
          max={MAX_MARQUEE_SPEED}
          value={speed}
          onChange={(next) => set({ speed: next }, "speed")}
        />
        <Select
          label="Direction"
          value={direction}
          options={MARQUEE_DIRECTIONS}
          onChange={(next) => set({ direction: next })}
        />
        <Select
          label="Slant: from corner to corner; the card's height sets how steep"
          value={slant}
          options={MARQUEE_SLANTS}
          onChange={(next) => set({ slant: next })}
        />
        <TextField
          tag="Separator"
          label="Separator between phrases; leave it empty for a space"
          value={separator}
          onChange={(next) => set({ separator: next })}
        />
      </FieldGrid>
      <div class="mt-0.5 flex h-7 items-center justify-between text-dim">
        Phrases
        <IconButton
          icon="plus"
          label="Add phrase"
          onClick={() => {
            const added = newPhrase(newId());
            set({ phrases: [...phrases, added] });
            setEdited(added.id);
          }}
        />
      </div>
      {phrases.length > 0 && (
        <ul class="m-0 grid list-none gap-1 p-0" aria-label="Phrases">
          {phrases.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                class={clsx(
                  "flex h-7 w-full min-w-0 cursor-pointer items-center rounded-md border border-solid border-line bg-line/30 px-2 text-left text-ink hover:border-dim active:opacity-80 focus-ring focus-visible:outline-offset-2",
                  i === at && "outline-2 outline-accent",
                )}
                aria-label={`Edit phrase ${i + 1}: ${p.text || "empty"}`}
                aria-pressed={i === at}
                onClick={() => setEdited(i === at ? "" : p.id)}
              >
                <span class={clsx("truncate", !p.text.trim() && "text-dim")}>
                  {p.text.trim() || "Empty phrase"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {phrase ? (
        <>
          {/* Keyed so a text being typed doesn't carry over to another phrase. */}
          <FieldGroup key={phrase.id}>
            <div class="flex items-center">
              <span class="mr-auto px-2">Phrase {at + 1}</span>
              <IconButton
                icon="up"
                label="Show phrase earlier"
                disabled={at === 0}
                onClick={() => move(-1)}
              />
              <IconButton
                icon="down"
                label="Show phrase later"
                disabled={at === phrases.length - 1}
                onClick={() => move(1)}
              />
              <IconButton
                icon="minus"
                label="Delete phrase"
                onClick={() => {
                  const rest = phrases.toSpliced(at, 1);
                  set({ phrases: rest });
                  setEdited((rest[at] ?? rest.at(-1))?.id ?? "");
                }}
              />
            </div>
            <Separator />
            <TextField
              tag="Text"
              label="Text"
              value={phrase.text}
              placeholder="Words to show"
              onChange={(text) => change({ text })}
            />
          </FieldGroup>
          <ColorField
            label="Color of the words; clear it for the card's text color"
            value={phrase.color || text.color}
            auto={!phrase.color}
            onAuto={() => change({ color: "" })}
            onChange={(color) => change({ color }, "color")}
          />
          {/* The outline and its color, side by side. */}
          <FieldGrid>
            <NumberField
              tag="Outline"
              label="Outline: px around the letters; clear it for the card's"
              max={MAX_OUTLINE}
              value={phrase.outline || text.outline}
              auto={!phrase.outline}
              onAuto={() => change({ outline: 0 })}
              onChange={(outline) => change({ outline }, "outline")}
            />
            <ColorField
              label="Color of the outline; clear it for the card's"
              value={phrase.outlineColor || text.outlineColor}
              auto={!phrase.outlineColor}
              onAuto={() => change({ outlineColor: "" })}
              onChange={(outlineColor) =>
                change({ outlineColor }, "outlineColor")
              }
            />
          </FieldGrid>
        </>
      ) : (
        phrases.length > 0 && (
          <p class="m-0 text-dim">Click a phrase to edit it.</p>
        )
      )}
    </>
  );
}
