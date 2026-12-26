import { FieldGrid } from "@/components/ui/field-grid";
import { NumberField } from "@/components/ui/number-field";
import { Select } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
import {
  MARQUEE_DIRECTIONS,
  MARQUEE_SLANTS,
  MAX_MARQUEE_SPEED,
} from "@/model/constants";
import type { CardData, Style } from "@/model/types";
import { setData } from "@/store/actions";
import { PhraseFields } from "./phrase-fields";

interface Props {
  id: string;
  data: CardData["marquee"];
  /** The card's text style, which phrases follow where they have no look of their own. */
  text: Style["text"];
}

/** How the words run, and the phrases. */
export function MarqueeFields({ id, data, text }: Props) {
  const { phrases, separator, speed, direction, slant } = data;
  const set = (patch: Partial<CardData["marquee"]>, key?: string) =>
    setData(id, patch, key);
  return (
    <>
      <FieldGrid>
        <NumberField
          tag="Speed"
          label="Speed: px a second"
          min={1}
          max={MAX_MARQUEE_SPEED}
          whole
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
      <PhraseFields
        phrases={phrases}
        text={text}
        outline
        onChange={(next, key) => set({ phrases: next }, key)}
      />
    </>
  );
}
