import { ColorField } from "@/components/ui/color-field";
import { FieldGrid } from "@/components/ui/field-grid";
import { NumberField } from "@/components/ui/number-field";
import { Section } from "@/components/ui/section";
import { DEFAULT_STYLE } from "@/model/constants";
import type { Style } from "@/model/types";
import { AddDelete } from "./add-delete";

interface Props {
  shadow: Style["shadow"];
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (shadow: Style["shadow"], key?: string) => void;
  /** See Section. */
  onReset?: () => void;
}

export function ShadowSection({ shadow, onChange, onReset }: Props) {
  return (
    <Section
      title="Shadow"
      onReset={onReset}
      action={
        <AddDelete
          name="shadow"
          present={shadow.opacity > 0}
          // A new shadow, not the one deleted.
          onAdd={() => onChange({ ...DEFAULT_STYLE.shadow, opacity: 40 })}
          onDelete={() => onChange({ ...shadow, opacity: 0 })}
        />
      }
    >
      {shadow.opacity > 0 && (
        <FieldGrid>
          <NumberField
            tag="%"
            label="Shadow opacity"
            min={1}
            max={100}
            value={shadow.opacity}
            onChange={(opacity) => onChange({ ...shadow, opacity }, "opacity")}
          />
          <ColorField
            label="Shadow color"
            value={shadow.color}
            onChange={(color) => onChange({ ...shadow, color }, "color")}
          />
          <NumberField
            tag="X"
            label="Shadow X"
            min={-200}
            max={200}
            value={shadow.x}
            onChange={(x) => onChange({ ...shadow, x }, "x")}
          />
          <NumberField
            tag="Y"
            label="Shadow Y"
            min={-200}
            max={200}
            value={shadow.y}
            onChange={(y) => onChange({ ...shadow, y }, "y")}
          />
          <NumberField
            tag="Blur"
            label="Shadow blur"
            max={200}
            value={shadow.blur}
            onChange={(blur) => onChange({ ...shadow, blur }, "blur")}
          />
        </FieldGrid>
      )}
    </Section>
  );
}
