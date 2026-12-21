import { ColorField } from "@/components/ui/color-field";
import { FieldGroup } from "@/components/ui/field-group";
import { IconButton } from "@/components/ui/icon-button";
import { NumberField } from "@/components/ui/number-field";
import { Select } from "@/components/ui/select";
import { DEFAULT_BEVEL, DEFAULT_SHADOW, SHADOW_TYPES } from "@/model/constants";
import type { Shadow } from "@/model/types";

/** Drop and inner shadows keep their numbers when switched; a bevel has its own. Hidden stays hidden. */
const convert = (s: Shadow, type: Shadow["type"]): Shadow =>
  type === "bevel"
    ? { ...DEFAULT_BEVEL, visible: s.visible }
    : {
        ...(s.type === "bevel" ? DEFAULT_SHADOW : s),
        type,
        visible: s.visible,
      };

interface Props {
  shadow: Shadow;
  isTop: boolean;
  isBottom: boolean;
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (shadow: Shadow, key?: string) => void;
  /** 1: up one layer, -1: down one layer. */
  onMove: (by: 1 | -1) => void;
  onRemove: () => void;
}

/** One shadow in the panel: pick its type, reorder, hide, delete, plus the fields for that type. */
export function ShadowItem({
  shadow,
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
            label="Shadow type"
            value={shadow.type}
            options={SHADOW_TYPES}
            onChange={(type) => onChange(convert(shadow, type))}
          />
        </div>
        <IconButton
          icon="up"
          label="Move shadow up"
          disabled={isTop}
          onClick={() => onMove(1)}
        />
        <IconButton
          icon="down"
          label="Move shadow down"
          disabled={isBottom}
          onClick={() => onMove(-1)}
        />
        <IconButton
          icon={shadow.visible ? "eye" : "eyeOff"}
          label={`${shadow.visible ? "Hide" : "Show"} shadow`}
          onClick={() => onChange({ ...shadow, visible: !shadow.visible })}
        />
        <IconButton icon="minus" label="Delete shadow" onClick={onRemove} />
      </div>
      <div class="field-cells">
        {shadow.type === "bevel" ? (
          <>
            <div class="col-span-2">
              <NumberField
                tag="Size"
                label="Bevel size"
                min={1}
                max={100}
                value={shadow.size}
                onChange={(size) => onChange({ ...shadow, size }, "size")}
              />
            </div>
            <ColorField
              label="Light side color: edges facing up or left"
              value={shadow.light}
              onChange={(light) => onChange({ ...shadow, light }, "light")}
            />
            <ColorField
              label="Dark side color: edges facing down or right"
              value={shadow.dark}
              onChange={(dark) => onChange({ ...shadow, dark }, "dark")}
            />
          </>
        ) : (
          <>
            <NumberField
              tag="%"
              label="Shadow opacity"
              min={1}
              max={100}
              value={shadow.opacity}
              onChange={(opacity) =>
                onChange({ ...shadow, opacity }, "opacity")
              }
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
          </>
        )}
      </div>
    </FieldGroup>
  );
}
