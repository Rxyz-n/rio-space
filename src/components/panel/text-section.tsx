import { Checkbox } from "@/components/ui/checkbox";
import { FieldGrid } from "@/components/ui/field-grid";
import { Icon } from "@/components/ui/icon";
import { NumberField } from "@/components/ui/number-field";
import { Section } from "@/components/ui/section";
import { Select } from "@/components/ui/select";
import { useFonts } from "@/hooks/use-fonts";
import { LED_FONT, MAX_OUTLINE } from "@/model/constants";
import type { Style } from "@/model/types";
import { AlignRow } from "./align-row";
import { ColorField } from "./color-field";

const FONTS = [
  "Segoe UI",
  "Arial",
  "Verdana",
  "Georgia",
  "Times New Roman",
  "Consolas",
  "Comic Sans MS",
  "Impact",
  "Literata",
  "Chakra Petch",
  LED_FONT,
];
const WEIGHTS: Record<string, string> = {
  100: "Thin",
  200: "Extra light",
  300: "Light",
  400: "Regular",
  500: "Medium",
  600: "Semibold",
  700: "Bold",
  800: "Extra bold",
  900: "Black",
};

interface Props {
  text: Style["text"];
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (patch: Partial<Style["text"]>, key?: string) => void;
  /** See Section. */
  onReset?: () => void;
}

export function TextSection({ text, onChange, onReset }: Props) {
  const installed = useFonts().filter((f) => !FONTS.includes(f));
  const known = [...FONTS, ...installed];
  // A layout can come with a font that isn't on this computer.
  const suggested = known.includes(text.font) ? FONTS : [text.font, ...FONTS];
  return (
    <Section title="Text" onReset={onReset}>
      <FieldGrid>
        <Select
          label="Font"
          value={text.font}
          options={Object.fromEntries(
            [...suggested, ...installed].map((f) => [f, f]),
          )}
          groups={
            installed.length
              ? { Suggested: suggested, "On this computer": installed }
              : undefined
          }
          onChange={(font) => onChange({ font })}
        />
        <Select
          label="Font weight"
          value={String(Math.round(text.weight / 100) * 100)}
          options={WEIGHTS}
          onChange={(weight) => onChange({ weight: Number(weight) })}
        />
        <NumberField
          tag={<Icon name="textSize" />}
          label="Text size (%)"
          min={10}
          max={500}
          value={text.size}
          onChange={(size) => onChange({ size }, "size")}
        />
        <NumberField
          tag={<Icon name="lineHeight" />}
          label="Line height (%)"
          min={50}
          max={300}
          value={text.lineHeight}
          onChange={(lineHeight) => onChange({ lineHeight }, "lineHeight")}
        />
        <NumberField
          tag="Outline"
          label="Outline: px around the letters"
          max={MAX_OUTLINE}
          value={text.outline}
          onChange={(outline) => onChange({ outline }, "outline")}
        />
        <ColorField
          label="Outline color"
          value={text.outlineColor}
          onChange={(outlineColor) =>
            onChange({ outlineColor }, "outlineColor")
          }
        />
      </FieldGrid>
      <AlignRow text={text} onChange={onChange} />
      <Checkbox
        label="Vertical trim"
        checked={text.trim}
        onChange={(trim) => onChange({ trim })}
      />
    </Section>
  );
}
