import { Checkbox } from "@/components/ui/checkbox";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { NumberField } from "@/components/ui/number-field";
import { Section } from "@/components/ui/section";
import { Separator } from "@/components/ui/separator";
import { useUi } from "@/hooks/use-ui";
import { isBuiltIn } from "@/model/constants";
import type { Doc } from "@/model/types";
import {
  alignLayout,
  deleteComponent,
  setFrame,
  setSpacing,
} from "@/store/actions";
import { AlignButtons } from "./align-buttons";
import { BorderSection } from "./border-section";
import { FillsSection } from "./fills-section";
import { FourRow } from "./four-row";
import { Panel } from "./index";
import { LockRow } from "./lock-row";
import { PaletteFields, ResetPalette } from "./palette-fields";

interface Props {
  doc: Doc;
}

export function FramePanel({ doc }: Props) {
  const { padding, gapX, gapY, fills, borders, overflow } = doc.frame;
  // The built-in ones are in every layout, so they can't be deleted.
  const components = doc.components.filter((c) => !isBuiltIn(c.id));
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

      {components.length > 0 && (
        <>
          <Separator />
          <Section title="Components">
            {components.map(({ id, name }) => {
              const count = doc.cards.filter((c) => c.component === id).length;
              return (
                <div key={id} class="flex items-center gap-2">
                  <span class="min-w-0 flex-1 truncate" title={name}>
                    {name}
                  </span>
                  <span class="text-dim">
                    {count} {count === 1 ? "card" : "cards"}
                  </span>
                  <IconButton
                    icon="minus"
                    label={`Delete ${name} (its cards keep their look)`}
                    onClick={() => deleteComponent(id)}
                  />
                </div>
              );
            })}
          </Section>
        </>
      )}
    </Panel>
  );
}
