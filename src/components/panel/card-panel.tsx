import { siteBrand, siteImage } from "@/components/shared/site-icon";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldGrid } from "@/components/ui/field-grid";
import { Icon } from "@/components/ui/icon";
import { NumberField } from "@/components/ui/number-field";
import { Section } from "@/components/ui/section";
import { Separator } from "@/components/ui/separator";
import { TextField } from "@/components/ui/text-field";
import type { Part } from "@/model/component";
import { ownParts, TEXT_PARTS } from "@/model/component";
import {
  CARD_NAMES,
  DEFAULT_LABEL,
  MAX_ROTATE,
  NO_LABEL,
} from "@/model/constants";
import { gapsOf } from "@/model/group";
import { lockOf } from "@/model/lock";
import { withPalette } from "@/model/palette";
import type { Card, Doc, Style } from "@/model/types";
import {
  alignLayout,
  resetCard,
  setData,
  setLabel,
  setStyle,
  setText,
} from "@/store/actions";
import { AddDelete } from "./add-delete";
import { AlignButtons } from "./align-buttons";
import { BedSection } from "./bed-section";
import { CatSection } from "./cat-section";
import { ColorsSection } from "./colors-section";
import { ComponentSection } from "./component-section";
import { ContentSection } from "./content-section";
import { CutsSection } from "./cuts-section";
import { EffectSection } from "./effect-section";
import { FourRow } from "./four-row";
import { GapRow } from "./gap-row";
import { Panel } from "./index";
import { LabelLookField } from "./label-look-field";
import { BorderSection, FillsSection, ShadowSection } from "./layers-section";
import { PositionSection } from "./position-section";
import { StickerColors } from "./sticker-fields";
import { TextSection } from "./text-section";

/** Parts of the text style with a section of their own, Colors. */
const COLOR_PARTS: Part[] = ["color", "secondary", "accent"];
const LETTER_PARTS = TEXT_PARTS.filter((p) => !COLOR_PARTS.includes(p));

/** Whether the text color shows on a card. Pictures and emoji keep their own colors. */
function showsTextColor(card: Card) {
  switch (card.type) {
    case "pictures":
      // Only the message shown instead of pictures has text.
      return !card.data.images.some((p) => p.visible);
    case "shortcut": {
      const { look, color, showTitle, sites } = card.data;
      const many = sites.length > 1;
      if (many && look === "list") return true;
      if (showTitle) return true;
      const emoji = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
      return sites.some((site) =>
        siteBrand(site)
          ? color === "mono"
          : !siteImage(site) && !emoji.test(site.icon),
      );
    }
    default:
      return true;
  }
}

interface Props {
  doc: Doc;
  card: Card;
  /** Set while a card is being chosen for this sticker to lock to. */
  locking: boolean;
  onLock: () => void;
  onMark: (id: string | null) => void;
}

export function CardPanel({ doc, card, locking, onLock, onMark }: Props) {
  const lock = lockOf(card);
  const component = doc.components.find((c) => c.id === card.component);
  const own = component ? ownParts(card.style, component.style) : [];
  const { fills, text, borders, radius, cuts, padding, shadows, ...style } =
    card.style;
  /** A sticker is drawn without the card's box: nothing that goes on the box or inside it shows. */
  const box = card.type !== "sticker";
  /** A Group shows other cards, with their own text, and always cuts them off at its edges. */
  const isGroup = card.type === "group";
  const filled = isGroup && doc.cards.some((c) => c.group === card.id);
  const isPet = card.type === "pet";
  /** The text style as the card shows it, with its Auto colors taken from the page. */
  const shown = withPalette(card.style, doc.palette).text;
  const set = (patch: Partial<Style>, key?: string) =>
    setStyle(card.id, patch, key);
  /** For a section that edits these parts: how to undo what was changed on this card, if anything was. */
  const reset = (...parts: Part[]) =>
    component && parts.some((p) => own.includes(p))
      ? () => resetCard(card.id, component, parts)
      : undefined;

  return (
    <Panel title={CARD_NAMES[card.type]}>
      {/* Keyed so a name being typed doesn't carry over to another card. */}
      <ComponentSection
        key={card.id}
        doc={doc}
        card={card}
        component={component}
        own={own}
      />
      <Separator />

      {isPet && (
        <>
          <CatSection card={card} />
          <Separator />
          <BedSection
            look={card.data.bed}
            onLook={(bed) => setData<"pet">(card.id, { bed })}
            text={text}
            shown={shown}
            onReset={reset("accent", "color", "align", "valign")}
            onChange={(patch, key) =>
              setText(card.id, patch, key && `text.${key}`)
            }
          />
          <Separator />
        </>
      )}
      {/* A Group has nothing to set. */}
      {!isPet && !isGroup && (
        <>
          <ContentSection card={card} text={shown} />
          <Separator />
        </>
      )}

      {box && (
        <>
          <Section
            title="Card label"
            action={
              <AddDelete
                name="card label"
                present={card.label.on}
                onAdd={() => setLabel(card.id, DEFAULT_LABEL)}
                onDelete={() => setLabel(card.id, NO_LABEL)}
              />
            }
          >
            {card.label.on && (
              <div class="grid gap-2">
                <LabelLookField doc={doc} card={card} />
                <TextField
                  tag="Title"
                  label="Title, along the top of the card"
                  value={card.label.title}
                  placeholder={DEFAULT_LABEL.title}
                  onChange={(title) => setLabel(card.id, { title })}
                />
                <TextField
                  tag="Tag"
                  label="Tag: a few words at the other end, hidden when the card is too narrow"
                  value={card.label.tag}
                  placeholder={DEFAULT_LABEL.tag}
                  onChange={(tag) => setLabel(card.id, { tag })}
                />
              </div>
            )}
          </Section>
          <Separator />
        </>
      )}

      <PositionSection
        card={card}
        lockedTo={lock ? doc.cards.find((c) => c.id === lock.card) : undefined}
        filled={filled}
        locking={locking}
        onLock={onLock}
        onMark={onMark}
      />
      <Separator />

      {isGroup && (
        <>
          <Section title="Alignment">
            <div class="flex justify-between">
              <AlignButtons
                disabled={!filled}
                onAlign={(axis, to) => alignLayout(axis, to, card.id)}
              />
            </div>
          </Section>
          <Separator />
        </>
      )}

      <Section
        title="Appearance"
        onReset={reset("opacity", "blur", "overflow")}
      >
        <FieldGrid>
          <NumberField
            tag={<Icon name="opacity" />}
            label="Card opacity, in %"
            max={100}
            value={style.opacity}
            onChange={(opacity) => set({ opacity }, "opacity")}
          />
          {card.type === "sticker" && (
            <NumberField
              tag={<Icon name="rotate" />}
              label="Rotate: degrees, clockwise"
              min={-MAX_ROTATE}
              max={MAX_ROTATE}
              whole
              value={card.data.rotate}
              onChange={(rotate) => setData(card.id, { rotate }, "rotate")}
            />
          )}
          {box && (
            <NumberField
              tag="Glass"
              label="Glass: blurs what is behind the card, visible when the fill is see-through"
              max={100}
              value={style.blur}
              onChange={(blur) => set({ blur }, "blur")}
            />
          )}
        </FieldGrid>
        {box && !isGroup && !isPet && (
          <Checkbox
            label="Clip content"
            checked={style.overflow === "clip"}
            onChange={(clip) => set({ overflow: clip ? "clip" : "auto" })}
          />
        )}
      </Section>
      <Separator />

      {card.type === "sticker" && (
        <StickerColors id={card.id} data={card.data} />
      )}

      {box && (
        <>
          {/* Keyed so the color selected on a gradient doesn't carry over to another card. */}
          <FillsSection
            key={`fills-${card.id}`}
            fills={fills}
            auto={doc.palette.card}
            onReset={reset("fills")}
            onChange={(next, key) =>
              set({ fills: next }, key && `fills.${key}`)
            }
          />
          <Separator />

          {/* On a Group, only its label has colors. */}
          {!isPet && (!isGroup || card.label.on) && (
            <>
              <ColorsSection
                text={text}
                shown={shown}
                showsText={card.label.on || showsTextColor(card)}
                onReset={reset(...COLOR_PARTS)}
                onChange={(patch, key) =>
                  setText(card.id, patch, key && `text.${key}`)
                }
              />
              <Separator />
            </>
          )}

          {!isGroup && !isPet && (
            <>
              <TextSection
                text={text}
                onReset={reset(...LETTER_PARTS)}
                onChange={(patch, key) =>
                  setText(card.id, patch, key && `text.${key}`)
                }
              />
              <Separator />
            </>
          )}

          <Section>
            <FourRow
              title="Padding"
              of="sides"
              lockKey={`paddingLocked.${card.id}`}
              value={padding}
              onReset={reset("padding")}
              onChange={(next, key) => set({ padding: next }, `padding.${key}`)}
            />
            {!isPet && (
              <GapRow
                lockKey={`gapLocked.${card.id}`}
                {...(isGroup ? gapsOf(card) : style)}
                auto={!isGroup}
                onReset={reset("gapX", "gapY")}
                onChange={set}
              />
            )}
            <FourRow
              title="Radius"
              of="corners"
              lockKey={`radiusLocked.${card.id}`}
              value={radius}
              onReset={reset("radius")}
              onChange={(next, key) => set({ radius: next }, `radius.${key}`)}
            />
          </Section>
          <Separator />

          <CutsSection
            cuts={cuts}
            onReset={reset("cuts")}
            onChange={(next, key) => set({ cuts: next }, key && `cuts.${key}`)}
          />
          <Separator />
        </>
      )}

      <BorderSection
        key={`border-${card.id}`}
        borders={borders}
        onReset={reset("borders")}
        onChange={(next, key) =>
          set({ borders: next }, key && `borders.${key}`)
        }
      />
      <Separator />

      <ShadowSection
        shadows={shadows}
        onReset={reset("shadows")}
        onChange={(next, key) =>
          set({ shadows: next }, key && `shadows.${key}`)
        }
      />

      {/* Last: it matters less than the rest. */}
      {box && (
        <>
          <Separator />
          <EffectSection
            effect={style.effect}
            onReset={reset("effect")}
            onChange={(effect, key) => set({ effect }, key && `effect.${key}`)}
          />
        </>
      )}
    </Panel>
  );
}
