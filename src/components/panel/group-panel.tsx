import { FieldGrid } from "@/components/ui/field-grid";
import { IconButton } from "@/components/ui/icon-button";
import { NumberField } from "@/components/ui/number-field";
import { Section } from "@/components/ui/section";
import { Separator } from "@/components/ui/separator";
import { boundsOf } from "@/layout/place";
import { FAR_PX } from "@/model/constants";
import { canMerge } from "@/model/group";
import type { Card } from "@/model/types";
import {
  alignCards,
  distributeCards,
  groupCards,
  moveCards,
  ungroup,
} from "@/store/actions";
import { SHORTCUTS, shortcutText } from "@/utils/shortcuts";
import { AlignButtons } from "./align-buttons";
import { Panel } from "./index";

interface Props {
  /** Two or more. */
  cards: Card[];
  onSelect: (ids: string[]) => void;
}

/** Several selected cards: they can be moved together, put in a Group, lined up and spread out. X and Y are those of the box around them. */
export function GroupPanel({ cards, onSelect }: Props) {
  const box = boundsOf(cards);
  const ids = cards.map((c) => c.id);
  const field = (axis: "x" | "y", name: string) => (
    <NumberField
      tag={axis.toUpperCase()}
      label={`${name} of the selected cards (px)`}
      min={-FAR_PX}
      max={FAR_PX}
      whole
      value={box[axis]}
      onChange={(n) => moveCards(ids, () => ({ [axis]: n }), axis)}
    />
  );
  return (
    <Panel title={`${cards.length} cards`}>
      <Section
        title="Position"
        action={
          cards[0].group ? (
            <IconButton
              icon="leaveGroup"
              label={`Remove from group (${shortcutText(SHORTCUTS.ungroup)})`}
              onClick={() => ungroup(ids)}
            />
          ) : (
            canMerge(cards) && (
              <IconButton
                icon="group"
                label={`Group (${shortcutText(SHORTCUTS.group)})`}
                onClick={() => onSelect([groupCards(ids)])}
              />
            )
          )
        }
      >
        <FieldGrid>
          {field("x", "X")}
          {field("y", "Y")}
        </FieldGrid>
      </Section>

      <Separator />

      <Section title="Alignment">
        <div class="flex justify-between">
          <AlignButtons onAlign={(axis, to) => alignCards(ids, axis, to)} />
          <div class="flex">
            <IconButton
              icon="distributeX"
              label="Distribute horizontally, a gap apart"
              onClick={() => distributeCards(ids, "x")}
            />
            <IconButton
              icon="distributeY"
              label="Distribute vertically, a gap apart"
              onClick={() => distributeCards(ids, "y")}
            />
          </div>
        </div>
      </Section>
    </Panel>
  );
}
