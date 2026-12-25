import { useState } from "preact/hooks";

import { FieldGroup } from "@/components/ui/field-group";
import { NumberField } from "@/components/ui/number-field";
import { Select } from "@/components/ui/select";
import { BORDER_EDGES, BORDER_LOOKS, BORDER_PLACES } from "@/model/constants";
import type { Border } from "@/model/types";
import { BorderImageDialog, BorderImageField } from "./border-image-field";
import { ColorField } from "./color-field";
import { ItemHeader } from "./item-header";
import type { LayerProps } from "./layers-section";
import { StopsField } from "./stops-field";

interface Props extends LayerProps<Border> {
  border: Border;
}

/** One border in the panel: pick its look, reorder, hide, delete, plus the fields for that look. */
export function BorderItem({
  border,
  isTop,
  isBottom,
  onChange,
  onMove,
  onRemove,
}: Props) {
  const [picking, setPicking] = useState(false);
  return (
    <>
      <FieldGroup>
        <ItemHeader
          name="border"
          isFirst={isTop}
          isLast={isBottom}
          onUp={() => onMove(1)}
          onDown={() => onMove(-1)}
          visible={border.visible}
          onToggle={() => onChange({ ...border, visible: !border.visible })}
          onRemove={onRemove}
        >
          <div class="mr-auto w-24">
            <Select
              label="Border look"
              value={border.look}
              options={BORDER_LOOKS}
              onChange={(look) => onChange({ ...border, look })}
            />
          </div>
        </ItemHeader>
        <div class="field-cells">
          <NumberField
            tag="Width"
            label="Border width"
            min={1}
            max={100}
            value={border.width}
            onChange={(width) => onChange({ ...border, width }, "width")}
          />
          {border.look === "rgb" ? (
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
          {border.look === "image" ? (
            <>
              <BorderImageField
                image={border.image}
                onClick={() => setPicking(true)}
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
              <NumberField
                tag="Outset"
                label="Outset: how far out of the card the image starts, in px"
                max={100}
                value={border.outset}
                onChange={(outset) => onChange({ ...border, outset }, "outset")}
              />
              <div class="col-span-2 flex">
                <ColorField
                  label="Tint: a color for the image, which keeps its whites; clear it for Auto"
                  value={border.tint || border.color}
                  auto={!border.tint}
                  onAuto={() => onChange({ ...border, tint: "" })}
                  onChange={(tint) => onChange({ ...border, tint }, "tint")}
                />
              </div>
            </>
          ) : (
            <Select
              class="col-span-2"
              label="Side of the card"
              value={border.side}
              options={BORDER_PLACES}
              onChange={(side) => onChange({ ...border, side })}
            />
          )}
          {border.look === "rgb" && (
            <StopsField
              stops={border.stops}
              onChange={(stops, key) => onChange({ ...border, stops }, key)}
            />
          )}
        </div>
      </FieldGroup>
      {/* Outside the group, which takes the borders off the fields in it. */}
      {border.look === "image" && (
        <BorderImageDialog
          open={picking}
          onClose={() => setPicking(false)}
          border={border}
          onChange={onChange}
        />
      )}
    </>
  );
}
