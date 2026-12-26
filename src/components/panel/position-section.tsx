import { Button } from "@/components/ui/button";
import { FieldGrid } from "@/components/ui/field-grid";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { NumberField } from "@/components/ui/number-field";
import { Section } from "@/components/ui/section";
import { CARD_NAMES, FAR_PX, MIN_PX } from "@/model/constants";
import type { Card, Rect } from "@/model/types";
import {
  fitGroup,
  setRect,
  toLayer,
  ungroup,
  unlockSticker,
} from "@/store/actions";
import { SHORTCUTS, shortcutText } from "@/utils/shortcuts";

interface Props {
  card: Card;
  /** The card a sticker is locked to. */
  lockedTo?: Card;
  /** Whether it is a Group with cards in it. */
  filled: boolean;
  /** Set while a card is being chosen for this sticker to lock to. */
  locking: boolean;
  onLock: () => void;
  /** Points out a card on the frame, or none. */
  onMark: (id: string | null) => void;
}

/** Place and size, in px, and which cards it covers. A sticker can be locked to a card, which then places it. */
export function PositionSection({
  card,
  lockedTo,
  filled,
  locking,
  onLock,
  onMark,
}: Props) {
  const { id } = card;
  const field = (axis: keyof Rect, name: string, min: number) => (
    <NumberField
      tag={axis.toUpperCase()}
      label={`${name} (px)`}
      min={min}
      max={FAR_PX}
      whole
      value={card[axis]}
      onChange={(n) => setRect(id, { [axis]: n }, axis)}
    />
  );
  return (
    <Section
      title="Position"
      action={
        <div class="flex">
          {card.type === "sticker" && !lockedTo && (
            <IconButton
              icon="lock"
              label="Lock to a card"
              pressed={locking}
              onClick={onLock}
            />
          )}
          {filled && (
            <IconButton
              icon="fit"
              label="Fit content"
              onClick={() => fitGroup(id)}
            />
          )}
          {filled && (
            <IconButton
              icon="ungroup"
              label={`Ungroup (${shortcutText(SHORTCUTS.ungroup)})`}
              onClick={() => ungroup([id])}
            />
          )}
          {card.group && (
            <IconButton
              icon="leaveGroup"
              label={`Remove from group (${shortcutText(SHORTCUTS.ungroup)})`}
              onClick={() => ungroup([id])}
            />
          )}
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
      {lockedTo && (
        <div
          class="flex h-7 items-center gap-2 text-dim"
          onPointerEnter={() => onMark(lockedTo.id)}
          onPointerLeave={() => onMark(null)}
        >
          <Icon name="lock" />
          <span class="min-w-0 flex-1 truncate text-ink">
            Locked to {CARD_NAMES[lockedTo.type]}
          </span>
          <Button
            onClick={() => {
              onMark(null);
              unlockSticker(id);
            }}
          >
            Unlock
          </Button>
        </div>
      )}
      {/* A locked sticker is placed by its card. */}
      <div class={lockedTo ? "opacity-50" : undefined} inert={!!lockedTo}>
        <FieldGrid>
          {field("x", "X", -FAR_PX)}
          {field("y", "Y", -FAR_PX)}
          {field("w", "Width", MIN_PX)}
          {field("h", "Height", MIN_PX)}
        </FieldGrid>
      </div>
    </Section>
  );
}
