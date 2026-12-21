import { ColorField } from "@/components/ui/color-field";
import { FieldGroup } from "@/components/ui/field-group";
import { IconButton } from "@/components/ui/icon-button";
import { NumberField } from "@/components/ui/number-field";
import { Select } from "@/components/ui/select";
import { BORDER_EDGES, BORDER_LOOKS, BORDER_PLACES } from "@/model/constants";
import type { Border } from "@/model/types";
import { CARD_SIDE } from "@/services/images";
import { ImageField } from "./image-field";
import { StopsField } from "./stops-field";

/** Width a border gets with its first image, px: thinner, a frame can hardly be seen. */
const FRAME_WIDTH = 24;

interface Props {
  border: Border;
  isTop: boolean;
  isBottom: boolean;
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (border: Border, key?: string) => void;
  /** 1: up one layer, -1: down one layer. */
  onMove: (by: 1 | -1) => void;
  onRemove: () => void;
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
  return (
    <FieldGroup>
      <div class="flex items-center">
        <div class="mr-auto w-24">
          <Select
            label="Border look"
            value={border.look}
            options={BORDER_LOOKS}
            onChange={(look) => onChange({ ...border, look })}
          />
        </div>
        <IconButton
          icon="up"
          label="Move border up"
          disabled={isTop}
          onClick={() => onMove(1)}
        />
        <IconButton
          icon="down"
          label="Move border down"
          disabled={isBottom}
          onClick={() => onMove(-1)}
        />
        <IconButton
          icon={border.visible ? "eye" : "eyeOff"}
          label={`${border.visible ? "Hide" : "Show"} border`}
          onClick={() => onChange({ ...border, visible: !border.visible })}
        />
        <IconButton icon="minus" label="Delete border" onClick={onRemove} />
      </div>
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
  );
}
