import { Icon } from "@/components/ui/icon";
import { NumberField } from "@/components/ui/number-field";
import { DEFAULT_FRAME } from "@/model/constants";
import type { Style } from "@/model/types";
import { LockRow } from "./lock-row";

type Gaps = Pick<Style, "gapX" | "gapY">;

interface Props extends Gaps {
  /** Whether they can be Auto. */
  auto?: boolean;
  /** See LockRow. */
  lockKey: string;
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (patch: Partial<Gaps>, key?: string) => void;
  /** See Section. */
  onReset?: () => void;
}

/** The room between the things a widget shows, with a lock to change both directions together. */
export function GapRow({
  lockKey,
  gapX,
  gapY,
  auto = true,
  onChange,
  onReset,
}: Props) {
  const orAuto = auto ? "; clear it for Auto" : "";
  const setBoth = (n: number | null, key?: string) =>
    onChange({ gapX: n, gapY: n }, key);
  return (
    <LockRow
      title="Gap"
      lockKey={lockKey}
      lockLabel="Change both together"
      same={gapX === gapY}
      onEven={() => setBoth(gapX)}
      onReset={onReset}
      one={
        <NumberField
          tag={<Icon name="gap" />}
          label={`Gap, both directions${orAuto}`}
          value={gapX ?? DEFAULT_FRAME.gapX}
          auto={gapX === null}
          onAuto={auto ? () => setBoth(null) : undefined}
          onChange={(n) => setBoth(n, "gap")}
        />
      }
      each={
        <>
          <NumberField
            tag="X"
            label={`Horizontal gap${orAuto}`}
            value={gapX ?? DEFAULT_FRAME.gapX}
            auto={gapX === null}
            onAuto={auto ? () => onChange({ gapX: null }) : undefined}
            onChange={(n) => onChange({ gapX: n }, "gapX")}
          />
          <NumberField
            tag="Y"
            label={`Vertical gap${orAuto}`}
            value={gapY ?? DEFAULT_FRAME.gapY}
            auto={gapY === null}
            onAuto={auto ? () => onChange({ gapY: null }) : undefined}
            onChange={(n) => onChange({ gapY: n }, "gapY")}
          />
        </>
      }
    />
  );
}
