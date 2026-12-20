import { useRef } from "preact/hooks";

import { linkImage } from "@/components/cards/link";
import { FieldGrid } from "@/components/ui/field-grid";
import { IconButton } from "@/components/ui/icon-button";
import { NumberField } from "@/components/ui/number-field";
import { Section } from "@/components/ui/section";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import type { Part } from "@/model/component";
import { ownParts, TEXT_PARTS } from "@/model/component";
import { CARD_NAMES, OVERFLOWS } from "@/model/constants";
import type { PartId } from "@/model/parts";
import { hasParts, textValues } from "@/model/parts";
import type { Card, Doc, Style } from "@/model/types";
import { resetCard, setStyle, setText } from "@/store/actions";
import { BorderSection } from "./border-section";
import { ComponentSection } from "./component-section";
import { ContentSection } from "./content-section";
import { FillsSection } from "./fills-section";
import { FourSection } from "./four-section";
import { GapSection } from "./gap-section";
import { Panel } from "./index";
import { PartsSections } from "./parts-sections";
import { PositionSection } from "./position-section";
import { ShadowSection } from "./shadow-section";
import { TextSection } from "./text-section";

/** Whether the text color shows on a card. Pictures and emoji keep their own colors. */
function showsTextColor(card: Card) {
  switch (card.type) {
    case "pictures":
      // Only the message shown instead of pictures has text.
      return !card.data.images.some((p) => p.visible);
    case "link": {
      const emoji = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
      const letter = !linkImage(card.data) && !emoji.test(card.data.icon);
      return card.data.showTitle || letter;
    }
    default:
      return true;
  }
}

interface Props {
  doc: Doc;
  card: Card;
  /** Called after the card's place or size is changed here. */
  onPlace: () => void;
  /** Shows the parts of the widget instead of the card. */
  inspecting: boolean;
  /** The part picked on the card. */
  part: PartId | null;
  onInspect: (on: boolean) => void;
}

export function CardPanel({
  doc,
  card,
  onPlace,
  inspecting,
  part,
  onInspect,
}: Props) {
  const inspectButton = useRef<HTMLButtonElement>(null);
  const component = doc.components.find((c) => c.id === card.component);
  const own = component ? ownParts(card.style, component.style) : [];
  const { fills, text, border, radius, padding, shadow, ...style } = card.style;
  const set = (patch: Partial<Style>, key?: string) =>
    setStyle(card.id, patch, key);
  /** For a section that edits these parts: how to undo what was changed on this card, if anything was. */
  const reset = (...parts: Part[]) => {
    const changed = parts.filter((p) => own.includes(p));
    return component && changed.length
      ? () => resetCard(card.id, component, changed)
      : undefined;
  };

  const inspect = hasParts(card) && (
    <IconButton
      ref={inspectButton}
      icon="inspect"
      label="Edit parts"
      pressed={inspecting}
      onClick={() => onInspect(!inspecting)}
    />
  );
  if (inspecting && hasParts(card))
    return (
      <Panel
        title={`${CARD_NAMES[card.type]} parts`}
        action={inspect}
        onBack={() => {
          // What has the focus goes away: keep the keyboard's place in the panel.
          if (document.activeElement?.matches(":focus-visible"))
            inspectButton.current!.focus();
          onInspect(false);
        }}
      >
        <PartsSections key={card.id} card={card} picked={part} />
      </Panel>
    );

  return (
    <Panel title={CARD_NAMES[card.type]} action={inspect}>
      {/* Keyed so a name being typed doesn't carry over to another card. */}
      <ComponentSection
        key={card.id}
        doc={doc}
        card={card}
        component={component}
        own={own}
      />
      <Separator />

      <ContentSection card={card} />
      <Separator />

      <PositionSection card={card} onPlace={onPlace} />
      <Separator />

      {/* Keyed so the color selected on a gradient doesn't carry over to another card. */}
      <FillsSection
        key={`fills-${card.id}`}
        fills={fills}
        onReset={reset("fills")}
        onChange={(next, key) => set({ fills: next }, key && `fills.${key}`)}
      />
      <Separator />

      <TextSection
        values={textValues(card)}
        showsColor={showsTextColor(card)}
        onReset={reset(...TEXT_PARTS)}
        onChange={(patch, key) => setText(card.id, patch, key && `text.${key}`)}
      />
      <Separator />

      <FourSection
        title="Padding"
        of="sides"
        lockKey="cardPaddingLocked"
        value={padding}
        onReset={reset("padding")}
        onChange={(next, key) => set({ padding: next }, `padding.${key}`)}
      />
      {hasParts(card) &&
        card.data.parts.filter((p) => p.visible).length > 1 && (
          <GapSection
            gapX={style.gapX}
            gapY={style.gapY}
            onReset={reset("gapX", "gapY")}
            onChange={set}
          />
        )}
      <FourSection
        title="Radius"
        of="corners"
        lockKey="radiusLocked"
        value={radius}
        onReset={reset("radius")}
        onChange={(next, key) => set({ radius: next }, `radius.${key}`)}
      />
      <Separator />

      <BorderSection
        key={`border-${card.id}`}
        border={border}
        onReset={reset("border")}
        onChange={(next, key) => set({ border: next }, key && `border.${key}`)}
      />
      <Separator />

      <ShadowSection
        shadow={shadow}
        onReset={reset("shadow")}
        onChange={(next, key) => set({ shadow: next }, key && `shadow.${key}`)}
      />
      <Separator />

      <Section title="Card" onReset={reset("opacity", "blur", "overflow")}>
        <FieldGrid>
          <NumberField
            tag="%"
            label="Card opacity"
            max={100}
            value={style.opacity}
            onChange={(opacity) => set({ opacity }, "opacity")}
          />
          <NumberField
            tag="Glass"
            label="Glass: blurs what is behind the card, visible when the fill is see-through"
            max={100}
            value={style.blur}
            onChange={(blur) => set({ blur }, "blur")}
          />
          <Select
            class="col-span-2"
            label="When the content doesn't fit"
            value={style.overflow}
            options={OVERFLOWS}
            onChange={(overflow) => set({ overflow })}
          />
        </FieldGrid>
      </Section>
    </Panel>
  );
}
