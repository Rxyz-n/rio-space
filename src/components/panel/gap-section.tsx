import { FieldGrid } from "@/components/ui/field-grid";
import { IconButton } from "@/components/ui/icon-button";
import { NumberField } from "@/components/ui/number-field";
import { Section } from "@/components/ui/section";
import { useUi } from "@/hooks/use-ui";
import { DEFAULT_FRAME } from "@/model/constants";
import type { Style } from "@/model/types";

type Gaps = Pick<Style, "gapX" | "gapY">;

interface Props extends Gaps {
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (patch: Partial<Gaps>, key?: string) => void;
  /** See Section. */
  onReset?: () => void;
}

/** The room between the things a widget shows, with a lock to change both directions together. */
export function GapSection({ gapX, gapY, onChange, onReset }: Props) {
  const [locked, setLocked] = useUi("cardGapLocked", true);
  const set = (axis: keyof Gaps, n: number | null, key?: string) =>
    locked
      ? onChange({ gapX: n, gapY: n }, key && "gap")
      : onChange({ [axis]: n }, key);
  return (
    <Section
      title="Gap"
      onReset={onReset}
      action={
        <IconButton
          icon={locked ? "lock" : "unlock"}
          label="Change both together"
          pressed={locked}
          onClick={() => setLocked(!locked)}
        />
      }
    >
      <FieldGrid>
        <NumberField
          tag="X"
          label="Horizontal gap; clear it for Auto"
          value={gapX ?? DEFAULT_FRAME.gapX}
          auto={gapX === null}
          onAuto={() => set("gapX", null)}
          onChange={(n) => set("gapX", n, "gapX")}
        />
        <NumberField
          tag="Y"
          label="Vertical gap; clear it for Auto"
          value={gapY ?? DEFAULT_FRAME.gapY}
          auto={gapY === null}
          onAuto={() => set("gapY", null)}
          onChange={(n) => set("gapY", n, "gapY")}
        />
      </FieldGrid>
    </Section>
  );
}
