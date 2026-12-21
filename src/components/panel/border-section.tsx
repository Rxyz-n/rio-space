import { ColorField } from "@/components/ui/color-field";
import { FieldGrid } from "@/components/ui/field-grid";
import { FieldGroup } from "@/components/ui/field-group";
import { NumberField } from "@/components/ui/number-field";
import { Section } from "@/components/ui/section";
import { Select } from "@/components/ui/select";
import {
  BORDER_EDGES,
  BORDER_LOOKS,
  BORDER_SIDES,
  DEFAULT_BORDER,
} from "@/model/constants";
import type { Style } from "@/model/types";
import { CARD_SIDE } from "@/services/images";
import { AddDelete } from "./add-delete";
import { ImageField } from "./image-field";
import { StopsField } from "./stops-field";

/** Width a border gets with its first image, px: thinner, a frame can hardly be seen. */
const FRAME_WIDTH = 24;

interface Props {
  border: Style["border"];
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (border: Style["border"], key?: string) => void;
  /** See Section. */
  onReset?: () => void;
}

export function BorderSection({ border, onChange, onReset }: Props) {
  const lights = border.look === "rgb" || border.look === "bar";
  return (
    <Section
      title="Border"
      onReset={onReset}
      action={
        <AddDelete
          name="border"
          present={border.width > 0}
          // A new border, not the one deleted: its lights and colors start over.
          onAdd={() => onChange({ ...DEFAULT_BORDER, width: 1 })}
          onDelete={() => onChange({ ...border, width: 0 })}
        />
      }
    >
      {border.width > 0 && (
        <FieldGrid>
          <Select
            class="col-span-2"
            label="Border look"
            value={border.look}
            options={BORDER_LOOKS}
            onChange={(look) => onChange({ ...border, look })}
          />
          <NumberField
            tag="Width"
            label="Border width"
            min={1}
            max={100}
            value={border.width}
            onChange={(width) => onChange({ ...border, width }, "width")}
          />
          {lights ? (
            <NumberField
              tag="Glow"
              label="Glow: light cast around the card"
              max={100}
              value={border.glow}
              onChange={(glow) => onChange({ ...border, glow }, "glow")}
            />
          ) : border.look === "image" ? (
            <NumberField
              tag="Corner %"
              label="Corner size: the part of the image that keeps its shape"
              min={1}
              max={50}
              value={border.corner}
              onChange={(corner) => onChange({ ...border, corner }, "corner")}
            />
          ) : (
            <ColorField
              label="Border color"
              value={border.color}
              onChange={(color) => onChange({ ...border, color }, "color")}
            />
          )}
          {border.look === "image" && (
            <>
              <ImageField
                image={border.image}
                maxSide={CARD_SIDE}
                onChange={(image, { w, h }) =>
                  onChange({
                    ...border,
                    image,
                    ratio: w / h,
                    width: border.image
                      ? border.width
                      : Math.max(border.width, FRAME_WIDTH),
                  })
                }
              />
              <Select
                label="Sides of the image"
                value={border.edges}
                options={BORDER_EDGES}
                onChange={(edges) => onChange({ ...border, edges })}
              />
              <NumberField
                tag="Inset %"
                label="Inset: how much of the frame's width the content stays clear of"
                max={100}
                value={border.inset}
                onChange={(inset) => onChange({ ...border, inset }, "inset")}
              />
              <ColorField
                label="Tint: a color for the image, which keeps its whites; clear it for Auto"
                value={border.tint || border.color}
                auto={!border.tint}
                onAuto={() => onChange({ ...border, tint: "" })}
                onChange={(tint) => onChange({ ...border, tint }, "tint")}
              />
            </>
          )}
          {border.look === "bar" && (
            <Select
              class="col-span-2"
              label="Side of the card"
              value={border.side}
              options={BORDER_SIDES}
              onChange={(side) => onChange({ ...border, side })}
            />
          )}
        </FieldGrid>
      )}
      {border.width > 0 && lights && (
        <FieldGroup>
          <div class="field-cells">
            <StopsField
              stops={border.stops}
              onChange={(stops, key) => onChange({ ...border, stops }, key)}
            />
          </div>
        </FieldGroup>
      )}
    </Section>
  );
}
