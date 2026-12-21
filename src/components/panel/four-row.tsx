import type { IconName } from "@/components/ui/icon";
import { Icon } from "@/components/ui/icon";
import { NumberField } from "@/components/ui/number-field";
import { useUi } from "@/hooks/use-ui";
import type { Four } from "@/model/types";
import { LockRow } from "./lock-row";

interface Field {
  icon: IconName;
  name: string;
  /** Place in the Four. */
  at: 0 | 1 | 2 | 3;
}

const SIDES: Field[] = [
  { icon: "paddingTop", name: "top", at: 0 },
  { icon: "paddingRight", name: "right", at: 1 },
  { icon: "paddingBottom", name: "bottom", at: 2 },
  { icon: "paddingLeft", name: "left", at: 3 },
];
const CORNERS: Field[] = [
  { icon: "radiusTopLeft", name: "top left", at: 0 },
  { icon: "radiusTopRight", name: "top right", at: 1 },
  { icon: "radiusBottomLeft", name: "bottom left", at: 3 },
  { icon: "radiusBottomRight", name: "bottom right", at: 2 },
];

interface Props {
  title: string;
  of: "sides" | "corners";
  /** Where the state of the lock is remembered. */
  lockKey: string;
  value: Four;
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (value: Four, key: string) => void;
  /** See Section. */
  onReset?: () => void;
}

/** Four numbers, one per side or corner, with a lock to change them together. */
export function FourRow({
  title,
  of,
  lockKey,
  value,
  onChange,
  onReset,
}: Props) {
  const [locked, setLocked] = useUi(lockKey, true);
  const setAll = (n: number) => onChange([n, n, n, n], "all");
  return (
    <LockRow
      title={title}
      locked={locked}
      lockLabel={`Change all 4 ${of} together`}
      onLock={setLocked}
      same={value.every((n) => n === value[0])}
      onReset={onReset}
      one={
        <NumberField
          tag={<Icon name={of === "sides" ? "padding" : "radiusTopLeft"} />}
          label={`${title}, all 4 ${of}`}
          value={value[0]}
          onChange={setAll}
        />
      }
      each={(of === "sides" ? SIDES : CORNERS).map(({ icon, name, at }) => (
        <NumberField
          key={name}
          tag={<Icon name={icon} />}
          label={`${title} ${name}`}
          value={value[at]}
          onChange={(n) =>
            locked ? setAll(n) : onChange(value.with(at, n) as Four, `${at}`)
          }
        />
      ))}
    />
  );
}
