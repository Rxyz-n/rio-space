import { Checkbox } from "@/components/ui/checkbox";
import { ColorField } from "@/components/ui/color-field";
import { FieldGrid } from "@/components/ui/field-grid";
import { Icon } from "@/components/ui/icon";
import { NumberField } from "@/components/ui/number-field";
import { Section } from "@/components/ui/section";
import type { textValues } from "@/model/parts";
import type { Style } from "@/model/types";
import { AlignButtons } from "./align-buttons";
import { FontFields } from "./font-fields";

interface Props {
  /** What the parts of the widget have, see textValues. */
  values: ReturnType<typeof textValues>;
  /** Whether the text color shows on this card; its field is hidden if not. */
  showsColor: boolean;
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (patch: Partial<Style["text"]>, key?: string) => void;
  /** See Section. */
  onReset?: () => void;
}

export function TextSection({ values, showsColor, onChange, onReset }: Props) {
  return (
    <Section title="Text" onReset={onReset}>
      <FieldGrid>
        <FontFields
          fonts={values.font}
          weights={values.weight}
          onChange={onChange}
        />
        {showsColor && (
          <ColorField
            label="Text color"
            value={values.color[0]}
            mixed={values.color.length > 1 ? values.color : undefined}
            onChange={(color) => onChange({ color }, "color")}
          />
        )}
        <NumberField
          tag={<Icon name="textSize" />}
          label="Text size (%)"
          min={10}
          max={500}
          value={values.size[0]}
          mixed={values.size.length > 1}
          onChange={(size) => onChange({ size }, "size")}
        />
        <NumberField
          tag={<Icon name="lineHeight" />}
          label="Line height (%)"
          min={50}
          max={300}
          value={values.lineHeight[0]}
          mixed={values.lineHeight.length > 1}
          onChange={(lineHeight) => onChange({ lineHeight }, "lineHeight")}
        />
      </FieldGrid>
      <AlignButtons
        aligns={values.align}
        valigns={values.valign}
        onChange={onChange}
      />
      {values.trim.length > 0 && (
        <Checkbox
          label="Vertical trim"
          checked={values.trim[0]}
          mixed={values.trim.length > 1}
          onChange={(trim) => onChange({ trim })}
        />
      )}
    </Section>
  );
}
