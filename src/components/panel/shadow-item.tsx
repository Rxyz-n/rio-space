import { FieldGroup } from "@/components/ui/field-group";
import { NumberField } from "@/components/ui/number-field";
import { Select } from "@/components/ui/select";
import { DEFAULT_BEVEL, DEFAULT_SHADOW, SHADOW_TYPES } from "@/model/constants";
import type { Shadow } from "@/model/types";
import { colorAndOpacity } from "@/utils/color";
import { ColorField } from "./color-field";
import { ItemHeader } from "./item-header";
import type { LayerProps } from "./layers-section";

/** Drop and inner shadows keep their numbers when switched; a bevel has its own. Hidden stays hidden. */
const convert = (s: Shadow, type: Shadow["type"]): Shadow =>
  type === "bevel"
    ? { ...DEFAULT_BEVEL, visible: s.visible }
    : {
        ...(s.type === "bevel" ? DEFAULT_SHADOW : s),
        type,
        visible: s.visible,
      };

interface Props extends LayerProps<Shadow> {
  shadow: Shadow;
  /** Only drop shadows: a sticker's. One of another type can still be turned into one. */
  dropOnly?: boolean;
}

/** One shadow in the panel: pick its type, reorder, hide, delete, plus the fields for that type. */
export function ShadowItem({
  shadow,
  dropOnly,
  isTop,
  isBottom,
  onChange,
  onMove,
  onRemove,
}: Props) {
  return (
    <FieldGroup>
      <ItemHeader
        name="shadow"
        isFirst={isTop}
        isLast={isBottom}
        onUp={() => onMove(1)}
        onDown={() => onMove(-1)}
        visible={shadow.visible}
        onToggle={() => onChange({ ...shadow, visible: !shadow.visible })}
        onRemove={onRemove}
      >
        <div class="mr-auto w-24">
          {dropOnly && shadow.type === "drop" ? (
            <span class="px-2">{SHADOW_TYPES.drop}</span>
          ) : (
            <Select
              label="Shadow type"
              value={shadow.type}
              options={SHADOW_TYPES}
              onChange={(type) => onChange(convert(shadow, type))}
            />
          )}
        </div>
      </ItemHeader>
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
            <ColorField
              label="Shadow color"
              value={shadow.color}
              opacity={shadow.opacity}
              onOpacity={(opacity) =>
                onChange({ ...shadow, opacity }, "opacity")
              }
              onChange={(c) =>
                onChange({ ...shadow, ...colorAndOpacity(c) }, "color")
              }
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
