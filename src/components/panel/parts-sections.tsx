import { useLayoutEffect, useRef } from "preact/hooks";

import { Checkbox } from "@/components/ui/checkbox";
import { ColorField } from "@/components/ui/color-field";
import { FieldGrid } from "@/components/ui/field-grid";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { NumberField } from "@/components/ui/number-field";
import { Section } from "@/components/ui/section";
import { Separator } from "@/components/ui/separator";
import type { CardWithParts, PartId } from "@/model/parts";
import {
  alignPart,
  cardLook,
  changeLook,
  hasAlign,
  hasFont,
  hasLines,
  hasPart,
  hasSize,
  hasValign,
  isList,
  isRow,
  movePart,
  PART_NAMES,
  partColors,
  placedWith,
  placePart,
  places,
  resetPart,
} from "@/model/parts";
import type { Align, PartLook, WidgetPart } from "@/model/types";
import { setParts } from "@/store/actions";
import { clsx } from "@/utils";
import { AlignButtons } from "./align-buttons";
import { FontFields } from "./font-fields";

interface Props {
  card: CardWithParts;
  picked: PartId | null;
}

/** Every part of a card's widget, in the order they show, each with its own fields. */
export function PartsSections({ card, picked }: Props) {
  const parts: WidgetPart<PartId>[] = card.data.parts;
  const at = places(card);
  const root = useRef<HTMLDivElement>(null);
  // Also when nothing is picked: the panel may have been scrolled down before these came in.
  useLayoutEffect(() => {
    const el = root.current!;
    (el.querySelector("[aria-current]") ?? el).scrollIntoView({
      block: picked ? "nearest" : "start",
    });
  }, [picked]);

  const save = (next: typeof parts, key?: string) =>
    setParts(card.id, next, key);

  /** The button just pressed with the keyboard, and its part. */
  const pressed = useRef<{ button: HTMLButtonElement; id: PartId } | null>(
    null,
  );
  /** For a button that may move, be disabled or go away, and so lose the focus. */
  const press = (id: PartId, next: typeof parts) => {
    const button = root.current!.querySelector<HTMLButtonElement>(
      "button:focus-visible",
    );
    pressed.current = button && { button, id };
    save(next);
  };
  useLayoutEffect(() => {
    if (!pressed.current) return;
    const { button, id } = pressed.current;
    pressed.current = null;
    const section = root.current!.querySelector(`[data-section="${id}"]`)!;
    const next =
      button.isConnected && !button.disabled
        ? button
        : section.querySelector<HTMLButtonElement>("button:enabled")!;
    next.focus();
  }, [parts]);

  return (
    <div ref={root}>
      {parts.map(
        (part, i) =>
          hasPart(card, part.id) && (
            <div
              key={part.id}
              data-section={part.id}
              aria-current={picked === part.id || undefined}
              class={clsx(
                picked === part.id &&
                  "bg-field/60 shadow-[inset_3px_0] shadow-accent",
              )}
            >
              {i > 0 && <Separator />}
              <PartSection
                part={part}
                card={cardLook(card, part.id)}
                row={isRow(card)}
                showsFont={hasFont(card, part.id)}
                colors={partColors(card, part)}
                showsLines={hasLines(card, part.id)}
                showsAlign={hasAlign(card, part.id)}
                movable={!isList(card)}
                together={placedWith(card, part.id)}
                isFirst={placedWith(card, part.id).includes(parts[0].id)}
                isLast={placedWith(card, part.id).includes(parts.at(-1)!.id)}
                onChange={(next, key) =>
                  save(
                    parts.map((p) => (p.id === part.id ? next : p)),
                    key && `part.${part.id}.${key}`,
                  )
                }
                valign={hasValign(card) ? at[i] : undefined}
                onAlign={(align) => save(alignPart(card, i, align))}
                onPlace={(valign) => save(placePart(card, i, valign))}
                onMove={(by) => press(part.id, movePart(card, i, by))}
                onReset={() => press(part.id, resetPart(card, i))}
              />
            </div>
          ),
      )}
    </div>
  );
}

interface PartProps {
  part: WidgetPart<PartId>;
  /** What it looks like without changes of its own. */
  card: PartLook;
  /** The parts are side by side instead of stacked. */
  row: boolean;
  showsFont: boolean;
  /** None when they can't be changed, several when the rows differ. */
  colors: string[];
  showsLines: boolean;
  showsAlign: boolean;
  /** Whether it can trade places with another part. */
  movable: boolean;
  /** This part, and those that move along with it. */
  together: PartId[];
  isFirst: boolean;
  isLast: boolean;
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (part: WidgetPart<PartId>, key?: string) => void;
  /** Where it shows, which can depend on the other parts. Missing when it can't go up or down by itself. */
  valign: Align | undefined;
  onAlign: (align: Align) => void;
  onPlace: (valign: Align) => void;
  onMove: (by: 1 | -1) => void;
  onReset: () => void;
}

function PartSection({
  part,
  card,
  row,
  showsFont,
  colors,
  showsLines,
  showsAlign,
  movable,
  together,
  isFirst,
  isLast,
  onChange,
  valign,
  onAlign,
  onPlace,
  onMove,
  onReset,
}: PartProps) {
  const name = PART_NAMES[part.id];
  const lower = /^[A-Z]+$/.test(name) ? name : name.toLowerCase();
  const moved = together
    .map((id) => PART_NAMES[id].toLowerCase())
    .join(" and ");
  // Only this goes away: the box can still be typed in.
  const hides = part.id === "text" ? "placeholder" : lower;
  const look = { ...card, ...part.own };
  const set = (patch: Partial<PartLook>, key?: string) =>
    onChange(changeLook(part, patch, card), key);
  return (
    <Section
      title={name}
      resetTo="the card's"
      onReset={Object.keys(part.own).length ? onReset : undefined}
      action={
        <>
          {movable && (
            <>
              <IconButton
                icon={row ? "left" : "up"}
                label={`Move ${moved} ${row ? "left" : "up"}`}
                disabled={isFirst}
                onClick={() => onMove(-1)}
              />
              <IconButton
                icon={row ? "right" : "down"}
                label={`Move ${moved} ${row ? "right" : "down"}`}
                disabled={isLast}
                onClick={() => onMove(1)}
              />
            </>
          )}
          <IconButton
            icon={part.visible ? "eye" : "eyeOff"}
            label={`${part.visible ? "Hide" : "Show"} ${hides}`}
            onClick={() => onChange({ ...part, visible: !part.visible })}
          />
        </>
      }
    >
      <FieldGrid>
        {showsFont && (
          <FontFields
            fonts={[look.font]}
            weights={[look.weight]}
            onChange={set}
          />
        )}
        {colors.length > 0 && (
          <ColorField
            label={`${name} color`}
            value={colors[0]}
            mixed={colors.length > 1 ? colors : undefined}
            onChange={(color) => set({ color }, "color")}
          />
        )}
        <NumberField
          tag="%"
          label={`${name} opacity`}
          max={100}
          value={look.opacity}
          onChange={(opacity) => set({ opacity }, "opacity")}
        />
        {hasSize(part.id) && (
          <NumberField
            tag={<Icon name="textSize" />}
            label="Text size (%)"
            min={10}
            max={500}
            value={look.size}
            onChange={(size) => set({ size }, "size")}
          />
        )}
        {showsLines && (
          <NumberField
            tag={<Icon name="lineHeight" />}
            label="Line height (%)"
            min={50}
            max={300}
            value={look.lineHeight}
            onChange={(lineHeight) => set({ lineHeight }, "lineHeight")}
          />
        )}
      </FieldGrid>
      {(showsAlign || valign) && (
        <AlignButtons
          aligns={showsAlign ? [look.align] : undefined}
          valigns={valign && [valign]}
          onChange={(patch) =>
            "valign" in patch ? onPlace(patch.valign) : onAlign(patch.align)
          }
        />
      )}
      {showsLines && (
        <Checkbox
          label="Vertical trim"
          checked={look.trim}
          onChange={(trim) => set({ trim })}
        />
      )}
    </Section>
  );
}
