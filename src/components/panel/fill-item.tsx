import { ColorField } from "@/components/ui/color-field";
import { FieldGroup } from "@/components/ui/field-group";
import { IconButton } from "@/components/ui/icon-button";
import { NumberField } from "@/components/ui/number-field";
import { Select } from "@/components/ui/select";
import { DARK, IMAGE_FITS, LIGHT } from "@/model/constants";
import type { Fill } from "@/model/types";
import { CARD_SIDE } from "@/services/images";
import { clsx } from "@/utils";
import { GradientField } from "./gradient-field";
import { ImageField } from "./image-field";

const TYPES: Record<Fill["type"], string> = {
  color: "Color",
  gradient: "Gradient",
  image: "Image",
};

const convert = (f: Fill, type: Fill["type"]): Fill => {
  const { opacity, visible } = f;
  const color =
    f.type === "color"
      ? f.color
      : f.type === "gradient"
        ? f.stops[0].color
        : DARK;
  if (type === "color") return { type, color, opacity, visible };
  if (type === "gradient")
    return {
      type,
      shape: "linear",
      angle: 180,
      stops: [
        { color, opacity: 100, at: 0 },
        { color: LIGHT, opacity: 100, at: 100 },
      ],
      opacity,
      visible,
    };
  // New fills start at 20% opacity (as a tint); an image that faint would look broken.
  return {
    type,
    image: "",
    fit: "fill",
    x: 50,
    y: 50,
    blur: 0,
    opacity: 100,
    visible,
  };
};

interface Props {
  fill: Fill;
  /** Its place, from 1, when it is one of a card's pictures: always an image, and "up" shows it earlier. */
  picture?: number;
  isTop: boolean;
  isBottom: boolean;
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (fill: Fill, key?: string) => void;
  /** 1: up one layer, -1: down one layer. */
  onMove: (by: 1 | -1) => void;
  onRemove: () => void;
}

/** One fill in the panel: pick its type, reorder, hide, delete, plus the fields for that type. */
export function FillItem({
  fill,
  picture,
  isTop,
  isBottom,
  onChange,
  onMove,
  onRemove,
}: Props) {
  const name = picture ? "picture" : "fill";
  return (
    <FieldGroup>
      <div class="flex items-center">
        <div class="mr-auto w-24">
          {picture ? (
            <span class="px-2">Picture {picture}</span>
          ) : (
            <Select
              label="Fill type"
              value={fill.type}
              options={TYPES}
              onChange={(type) => onChange(convert(fill, type))}
            />
          )}
        </div>
        <IconButton
          icon="up"
          label={picture ? "Show picture earlier" : "Move fill up"}
          disabled={isTop}
          onClick={() => onMove(1)}
        />
        <IconButton
          icon="down"
          label={picture ? "Show picture later" : "Move fill down"}
          disabled={isBottom}
          onClick={() => onMove(-1)}
        />
        <IconButton
          icon={fill.visible ? "eye" : "eyeOff"}
          label={`${fill.visible ? "Hide" : "Show"} ${name}`}
          onClick={() => onChange({ ...fill, visible: !fill.visible })}
        />
        <IconButton icon="minus" label={`Delete ${name}`} onClick={onRemove} />
      </div>
      <div class="field-cells">
        {fill.type === "image" ? (
          <>
            <ImageField
              image={fill.image}
              maxSide={picture && CARD_SIDE}
              onChange={(image) => onChange({ ...fill, image })}
            />
            <Select
              label="Image fit"
              value={fill.fit}
              options={IMAGE_FITS}
              onChange={(fit) => onChange({ ...fill, fit })}
            />
            {fill.fit !== "tile" && (
              <>
                <NumberField
                  tag="X %"
                  label="Horizontal position"
                  max={100}
                  value={fill.x}
                  onChange={(x) => onChange({ ...fill, x }, "x")}
                />
                <NumberField
                  tag="Y %"
                  label="Vertical position"
                  max={100}
                  value={fill.y}
                  onChange={(y) => onChange({ ...fill, y }, "y")}
                />
              </>
            )}
            <NumberField
              tag="Blur"
              label="Blur"
              max={100}
              value={fill.blur}
              onChange={(blur) => onChange({ ...fill, blur }, "blur")}
            />
          </>
        ) : fill.type === "color" ? (
          <ColorField
            label="Fill color"
            value={fill.color}
            onChange={(color) => onChange({ ...fill, color }, "color")}
          />
        ) : (
          <GradientField fill={fill} onChange={onChange} />
        )}
        {/* Alone in its row for a gradient, which also has an opacity per color: so spell out which one this is. */}
        <div class={clsx(fill.type === "gradient" && "col-span-2")}>
          <NumberField
            tag={fill.type === "gradient" ? "Fill %" : "%"}
            label="Opacity"
            max={100}
            value={fill.opacity}
            onChange={(opacity) => onChange({ ...fill, opacity }, "opacity")}
          />
        </div>
      </div>
    </FieldGroup>
  );
}
