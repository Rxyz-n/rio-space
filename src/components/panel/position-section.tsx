import { FieldGrid } from "@/components/ui/field-grid";
import { IconButton } from "@/components/ui/icon-button";
import { NumberField } from "@/components/ui/number-field";
import { Section } from "@/components/ui/section";
import { FAR_PX, KEEP_PX, MIN_PX } from "@/model/constants";
import type { Card, Rect } from "@/model/types";
import { setRect, toLayer } from "@/store/actions";

interface Props {
  card: Card;
  /** Called after each change. */
  onPlace: () => void;
}

/** Place and size, in px, and which cards it covers. */
export function PositionSection({ card, onPlace }: Props) {
  const { id } = card;
  const field = (axis: keyof Rect, name: string, min: number) => (
    <NumberField
      tag={axis.toUpperCase()}
      label={`${name} (px)`}
      min={min}
      max={FAR_PX}
      value={card[axis]}
      onChange={(n) => {
        setRect(id, { [axis]: n }, axis);
        onPlace();
      }}
    />
  );
  return (
    <Section
      title="Position"
      action={
        <div class="flex">
          <IconButton
            icon="toFront"
            label="Bring to front"
            onClick={() => toLayer(id, "front")}
          />
          <IconButton
            icon="toBack"
            label="Send to back"
            onClick={() => toLayer(id, "back")}
          />
        </div>
      }
    >
      <FieldGrid>
        {field("x", "X", KEEP_PX - card.w)}
        {field("y", "Y", KEEP_PX - card.h)}
        {field("w", "Width", MIN_PX)}
        {field("h", "Height", MIN_PX)}
      </FieldGrid>
    </Section>
  );
}
