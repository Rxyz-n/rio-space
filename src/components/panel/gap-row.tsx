import { Icon } from "@/components/ui/icon";
import { NumberField } from "@/components/ui/number-field";
import { useUi } from "@/hooks/use-ui";
import { DEFAULT_FRAME } from "@/model/constants";
import type { Style } from "@/model/types";
import { LockRow } from "./lock-row";

type Gaps = Pick<Style, "gapX" | "gapY">;

interface Props extends Gaps {
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (patch: Partial<Gaps>, key?: string) => void;
  /** See Section. */
  onReset?: () => void;
}

/** The room between the things a widget shows, with a lock to change both directions together. */
export function GapRow({ gapX, gapY, onChange, onReset }: Props) {
  const [locked, setLocked] = useUi("cardGapLocked", true);
  const set = (axis: keyof Gaps, n: number | null, key?: string) =>
    locked
      ? onChange({ gapX: n, gapY: n }, key && "gap")
      : onChange({ [axis]: n }, key);
  return (
    <LockRow
      title="Gap"
      locked={locked}
      lockLabel="Change both together"
      onLock={setLocked}
      same={gapX === gapY}
      onReset={onReset}
      one={
        <NumberField
          tag={<Icon name="gap" />}
          label="Gap, both directions; clear it for Auto"
          value={gapX ?? DEFAULT_FRAME.gapX}
          auto={gapX === null}
          onAuto={() => set("gapX", null)}
          onChange={(n) => set("gapX", n, "gapX")}
        />
      }
      each={
        <>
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
        </>
      }
    />
  );
}
