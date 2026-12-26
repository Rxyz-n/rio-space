import { FieldGrid } from "@/components/ui/field-grid";
import { NumberField } from "@/components/ui/number-field";
import { Select } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
import {
  LED_EFFECTS,
  MARQUEE_DIRECTIONS,
  MAX_HOLD,
  MAX_MARQUEE_SPEED,
} from "@/model/constants";
import type { CardData, Style } from "@/model/types";
import { setData } from "@/store/actions";
import { PhraseFields } from "./phrase-fields";

interface Props {
  id: string;
  data: CardData["led-board"];
  /** The card's text style, the color of phrases without their own. */
  text: Style["text"];
}

/** How the words come and go, and the phrases. Scroll runs them all round like a marquee; the other effects show one at a time. */
export function LedFields({ id, data, text }: Props) {
  const { phrases, separator, speed, direction, effect, hold } = data;
  const set = (patch: Partial<CardData["led-board"]>, key?: string) =>
    setData(id, patch, key);
  return (
    <>
      <FieldGrid>
        <Select
          label="Effect: how the phrases come and go"
          value={effect}
          options={LED_EFFECTS}
          onChange={(next) => set({ effect: next })}
        />
        <NumberField
          tag="Speed"
          label={
            effect === "scroll"
              ? "Speed: px a second"
              : "Speed: px a second, of a phrase too long for the board"
          }
          min={1}
          max={MAX_MARQUEE_SPEED}
          whole
          value={speed}
          onChange={(next) => set({ speed: next }, "speed")}
        />
        {effect === "scroll" ? (
          <>
            <Select
              label="Direction"
              value={direction}
              options={MARQUEE_DIRECTIONS}
              onChange={(next) => set({ direction: next })}
            />
            <TextField
              tag="Separator"
              label="Separator between phrases; leave it empty for a space"
              value={separator}
              onChange={(next) => set({ separator: next })}
            />
          </>
        ) : (
          <NumberField
            tag="Hold"
            label="Hold: seconds each phrase stays still"
            min={1}
            max={MAX_HOLD}
            whole
            value={hold}
            onChange={(next) => set({ hold: next }, "hold")}
          />
        )}
      </FieldGrid>
      <PhraseFields
        phrases={phrases}
        text={text}
        outline={false}
        onChange={(next, key) => set({ phrases: next }, key)}
      />
    </>
  );
}
