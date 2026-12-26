import { NamedRow } from "@/components/ui/named-row";
import { Section } from "@/components/ui/section";
import { Select } from "@/components/ui/select";
import { BED_LOOKS } from "@/model/constants";
import type { BedLook, Style } from "@/model/types";
import { AlignRow } from "./align-row";
import { ColorField } from "./color-field";

interface Props {
  look: BedLook;
  onLook: (look: BedLook) => void;
  text: Style["text"];
  /** The same as the card shows it, with its Auto colors taken from the page. */
  shown: Style["text"];
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (patch: Partial<Style["text"]>, key?: string) => void;
  /** See Section. */
  onReset?: () => void;
}

/** The bed of a Pixel pet, instead of the text its card doesn't have: it is drawn in the accent and text colors, and stands where the text would. */
export const BedSection = ({
  look,
  onLook,
  text,
  shown,
  onChange,
  onReset,
}: Props) => (
  <Section title="Bed" onReset={onReset}>
    <div class="grid gap-2">
      <NamedRow name="Look">
        <Select
          class="min-w-0 flex-1"
          label="Kind of bed"
          value={look}
          options={BED_LOOKS}
          onChange={onLook}
        />
      </NamedRow>
      <NamedRow name="Color">
        <ColorField
          label="Color of the bed; clear it for Auto"
          value={shown.accent}
          auto={!text.accent}
          onAuto={() => onChange({ accent: "" })}
          onChange={(accent) => onChange({ accent }, "accent")}
        />
      </NamedRow>
      <NamedRow name="Outline">
        <ColorField
          label="Outline color of the bed; clear it for Auto"
          value={shown.color}
          auto={!text.color}
          onAuto={() => onChange({ color: "" })}
          onChange={(color) => onChange({ color }, "color")}
        />
      </NamedRow>
    </div>
    <AlignRow text={text} onChange={onChange} />
  </Section>
);
