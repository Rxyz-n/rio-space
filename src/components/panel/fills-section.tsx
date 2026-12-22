import { IconButton } from "@/components/ui/icon-button";
import { Section } from "@/components/ui/section";
import { DARK, MAX_FILLS, solid } from "@/model/constants";
import type { Fill } from "@/model/types";
import { FillItem } from "./fill-item";

interface Props {
  fills: Fill[];
  /** See FillItem. */
  auto?: string;
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (fills: Fill[], key?: string) => void;
  /** See Section. */
  onReset?: () => void;
}

export function FillsSection({ fills, auto, onChange, onReset }: Props) {
  const add = () => onChange([...fills, solid(DARK, fills.length ? 20 : 100)]);
  return (
    <Section
      title="Fill"
      onReset={onReset}
      action={
        fills.length < MAX_FILLS && (
          <IconButton icon="plus" label="Add fill" onClick={add} />
        )
      }
    >
      {/* The topmost fill is listed first, like in Figma; in the data it comes last. */}
      {fills
        .map((fill, i) => (
          <FillItem
            key={i}
            fill={fill}
            auto={auto}
            isTop={i === fills.length - 1}
            isBottom={i === 0}
            onChange={(next, key) =>
              onChange(fills.with(i, next), key && `${i}.${key}`)
            }
            onMove={(by) =>
              onChange(fills.with(i, fills[i + by]).with(i + by, fill))
            }
            onRemove={() => onChange(fills.toSpliced(i, 1))}
          />
        ))
        .reverse()}
    </Section>
  );
}
