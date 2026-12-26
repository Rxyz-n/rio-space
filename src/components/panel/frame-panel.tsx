import { Checkbox } from "@/components/ui/checkbox";
import { Section } from "@/components/ui/section";
import { Separator } from "@/components/ui/separator";
import type { Doc, Frame } from "@/model/types";
import { getPage } from "@/store";
import { alignLayout, setFrame, setSpacing } from "@/store/actions";
import { AlignButtons } from "./align-buttons";
import { EffectSection } from "./effect-section";
import { FourRow } from "./four-row";
import { GapRow } from "./gap-row";
import { Panel } from "./index";
import { BorderSection, FillsSection } from "./layers-section";
import { PaletteFields, ResetPalette } from "./palette-fields";

interface Props {
  doc: Doc;
}

export function FramePanel({ doc }: Props) {
  const { padding, gapX, gapY, fills, effect, borders, overflow } = doc.frame;

  return (
    <Panel title="Frame">
      <Section>
        <FourRow
          title="Padding"
          of="sides"
          lockKey={`paddingLocked.${getPage()}`}
          value={padding}
          onChange={(next, key) =>
            setSpacing({ padding: next }, `padding.${key}`)
          }
        />
        <GapRow
          lockKey={`gapLocked.${getPage()}`}
          gapX={gapX}
          gapY={gapY}
          auto={false}
          // Never Auto here, so never null.
          onChange={(patch, key = "gap") =>
            setSpacing(patch as Partial<Pick<Frame, "gapX" | "gapY">>, key)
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
