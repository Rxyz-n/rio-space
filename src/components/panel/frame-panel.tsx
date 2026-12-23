import { Checkbox } from "@/components/ui/checkbox";
import { Icon } from "@/components/ui/icon";
import { NumberField } from "@/components/ui/number-field";
import { Section } from "@/components/ui/section";
import { Separator } from "@/components/ui/separator";
import { useUi } from "@/hooks/use-ui";
import type { Doc } from "@/model/types";
import { alignLayout, setFrame, setSpacing } from "@/store/actions";
import { AlignButtons } from "./align-buttons";
import { EffectSection } from "./effect-section";
import { FourRow } from "./four-row";
import { Panel } from "./index";
import { BorderSection, FillsSection } from "./layers-section";
import { LockRow } from "./lock-row";
import { PaletteFields, ResetPalette } from "./palette-fields";

interface Props {
  doc: Doc;
}

export function FramePanel({ doc }: Props) {
  const { padding, gapX, gapY, fills, effect, borders, overflow } = doc.frame;
  const [gapLocked, setGapLocked] = useUi("gapLocked", true);

  const setGap = (axis: "gapX" | "gapY", n: number) =>
    setSpacing(
      gapLocked ? { gapX: n, gapY: n } : { [axis]: n },
      gapLocked ? "gap" : axis,
    );

  return (
    <Panel title="Frame">
      <Section>
        <FourRow
          title="Padding"
          of="sides"
          lockKey="paddingLocked"
          value={padding}
          onChange={(next, key) =>
            setSpacing({ padding: next }, `padding.${key}`)
          }
        />
        <LockRow
          title="Gap"
          locked={gapLocked}
          lockLabel="Change both together"
          onLock={setGapLocked}
          same={gapX === gapY}
          one={
            <NumberField
              tag={<Icon name="gap" />}
              label="Gap, both directions"
              value={gapX}
              onChange={(n) => setGap("gapX", n)}
            />
          }
          each={
            <>
              <NumberField
                tag="X"
                label="Horizontal gap"
                value={gapX}
                onChange={(n) => setGap("gapX", n)}
              />
              <NumberField
                tag="Y"
                label="Vertical gap"
                value={gapY}
                onChange={(n) => setGap("gapY", n)}
              />
            </>
          }
        />
        <Checkbox
          label="Clip content"
          checked={overflow === "clip"}
          onChange={(clip) => setFrame({ overflow: clip ? "clip" : "auto" })}
        />
      </Section>

      <Separator />

      <Section title="Alignment">
        <div class="flex justify-between">
          <AlignButtons
            disabled={doc.cards.length === 0}
            onAlign={alignLayout}
          />
        </div>
      </Section>

      <Separator />

      <Section title="Colors" action={<ResetPalette palette={doc.palette} />}>
        <PaletteFields palette={doc.palette} />
      </Section>

      <Separator />

      <FillsSection
        fills={fills}
        onChange={(next, key) =>
          setFrame({ fills: next }, key && `fills.${key}`)
        }
      />
      <Separator />

      <BorderSection
        borders={borders}
        onChange={(next, key) =>
          setFrame({ borders: next }, key && `borders.${key}`)
        }
      />
      <Separator />

      {/* After the look of the page: it matters less. */}
      <EffectSection
        effect={effect}
        page
        onChange={(next, key) =>
          setFrame({ effect: next }, key && `effect.${key}`)
        }
      />
    </Panel>
  );
}
