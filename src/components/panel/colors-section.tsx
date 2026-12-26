import { NamedRow } from "@/components/ui/named-row";
import { Section } from "@/components/ui/section";
import type { Style } from "@/model/types";
import { secondaryOf } from "@/utils/color";
import { ColorField } from "./color-field";

interface Props {
  text: Style["text"];
  /** The same as the card shows it, with its Auto colors taken from the page. */
  shown: Style["text"];
  /** Whether the text color shows on this card; its fields are hidden if not. */
  showsText: boolean;
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (patch: Partial<Style["text"]>, key?: string) => void;
  /** See Section. */
  onReset?: () => void;
}

/** The colors of what is on a card, one row each like the page's. */
export const ColorsSection = ({
  text,
  shown,
  showsText,
  onChange,
  onReset,
}: Props) => (
  <Section title="Colors" onReset={onReset}>
    {showsText && (
      <>
        <NamedRow name="Text">
          <ColorField
            label="Text color; clear it for Auto"
            value={shown.color}
            auto={!text.color}
            onAuto={() => onChange({ color: "" })}
            onChange={(color) => onChange({ color }, "color")}
          />
        </NamedRow>
        <NamedRow name="Secondary">
          <ColorField
            label="Secondary text color, for what is beside the main text; clear it for Auto"
            value={secondaryOf(shown.secondary, shown.color)}
            auto={!text.secondary}
            onAuto={() => onChange({ secondary: "" })}
            onChange={(secondary) => onChange({ secondary }, "secondary")}
          />
        </NamedRow>
      </>
    )}
    <NamedRow name="Accent">
      <ColorField
        label="Accent color of this card; clear it for Auto"
        value={shown.accent}
        auto={!text.accent}
        onAuto={() => onChange({ accent: "" })}
        onChange={(accent) => onChange({ accent }, "accent")}
      />
    </NamedRow>
  </Section>
);
