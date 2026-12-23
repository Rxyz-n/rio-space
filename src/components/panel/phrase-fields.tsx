import { useState } from "preact/hooks";

import { FieldGroup } from "@/components/ui/field-group";
import { IconButton } from "@/components/ui/icon-button";
import { NumberField } from "@/components/ui/number-field";
import { TextField } from "@/components/ui/text-field";
import { MAX_OUTLINE, newPhrase } from "@/model/constants";
import type { MarqueePhrase, Style } from "@/model/types";
import { clsx, newId } from "@/utils";
import { ColorField } from "./color-field";
import { ItemHeader } from "./item-header";

interface Props {
  phrases: MarqueePhrase[];
  /** The card's text style, which phrases follow where they have no look of their own. */
  text: Style["text"];
  /** Whether phrases have an outline of their own: not on an LED board. */
  outline: boolean;
  /** `key`: consecutive changes with the same key merge into one undo step. */
  onChange: (phrases: MarqueePhrase[], key?: string) => void;
}

/** The phrases of a marquee or an LED board: like pictures, one of them is edited at a time, below the list. */
export function PhraseFields({ phrases, text, outline, onChange }: Props) {
  const [edited, setEdited] = useState("");
  // -1 when none is edited, also when undo took it away.
  const at = phrases.findIndex((p) => p.id === edited);
  const phrase = phrases[at];
  const change = (patch: Partial<MarqueePhrase>, key?: string) =>
    onChange(
      phrases.with(at, { ...phrase, ...patch }),
      key && `${phrase.id}.${key}`,
    );
  const move = (by: 1 | -1) =>
    onChange(phrases.with(at, phrases[at + by]).with(at + by, phrase));
  return (
    <>
      <div class="mt-0.5 flex h-7 items-center justify-between text-dim">
        Phrases
        <IconButton
          icon="plus"
          label="Add phrase"
          onClick={() => {
            const added = newPhrase(newId());
            onChange([...phrases, added]);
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
        // Keyed so a text being typed doesn't carry over to another phrase.
        <FieldGroup key={phrase.id}>
          <ItemHeader
            name="phrase"
            inTurn
            isFirst={at === 0}
            isLast={at === phrases.length - 1}
            onUp={() => move(-1)}
            onDown={() => move(1)}
            onRemove={() => {
              const rest = phrases.toSpliced(at, 1);
              onChange(rest);
              setEdited((rest[at] ?? rest.at(-1))?.id ?? "");
            }}
          >
            <span class="mr-auto px-2">Phrase {at + 1}</span>
          </ItemHeader>
          <div class="field-cells">
            <div class="col-span-2">
              <TextField
                tag="Text"
                label="Text"
                value={phrase.text}
                placeholder="Words to show"
                onChange={(text) => change({ text })}
              />
            </div>
            <div class="col-span-2">
              <ColorField
                label="Color of the words; clear it for the card's text color"
                value={phrase.color || text.color}
                auto={!phrase.color}
                onAuto={() => change({ color: "" })}
                onChange={(color) => change({ color }, "color")}
              />
            </div>
            {outline && (
              <>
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
              </>
            )}
          </div>
        </FieldGroup>
      ) : (
        phrases.length > 0 && (
          <p class="m-0 text-dim">Click a phrase to edit it.</p>
        )
      )}
    </>
  );
}
