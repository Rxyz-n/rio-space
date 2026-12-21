import { FieldGrid } from "@/components/ui/field-grid";
import { NumberField } from "@/components/ui/number-field";
import { Section } from "@/components/ui/section";
import { boundsOf } from "@/layout/place";
import { FAR_PX, KEEP_PX } from "@/model/constants";
import type { Card } from "@/model/types";
import { moveCards } from "@/store/actions";
import { Panel } from "./index";

interface Props {
  /** Two or more. */
  cards: Card[];
}

/** Several selected cards: for now they can only be moved together. X and Y are those of the box around them. */
export function GroupPanel({ cards }: Props) {
  const box = boundsOf(cards);
  const ids = cards.map((c) => c.id);
  const field = (axis: "x" | "y", len: "w" | "h", name: string) => (
    <NumberField
      tag={axis.toUpperCase()}
      label={`${name} of the selected cards (px)`}
      // As far as every card keeps part of itself on screen.
      min={Math.max(
        ...cards.map((c) => box[axis] - c[axis] + KEEP_PX - c[len]),
      )}
      max={FAR_PX}
      value={box[axis]}
      onChange={(n) => moveCards(ids, () => ({ [axis]: n }), axis)}
    />
  );
  return (
    <Panel title={`${cards.length} cards`}>
      <Section title="Position">
        <FieldGrid>
          {field("x", "w", "X")}
          {field("y", "h", "Y")}
        </FieldGrid>
      </Section>
    </Panel>
  );
}
