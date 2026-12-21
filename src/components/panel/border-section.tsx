import { IconButton } from "@/components/ui/icon-button";
import { Section } from "@/components/ui/section";
import { DEFAULT_BORDER, MAX_BORDERS } from "@/model/constants";
import type { Border } from "@/model/types";
import { BorderItem } from "./border-item";

interface Props {
  borders: Border[];
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (borders: Border[], key?: string) => void;
  /** See Section. */
  onReset?: () => void;
}

export function BorderSection({ borders, onChange, onReset }: Props) {
  return (
    <Section
      title="Border"
      onReset={onReset}
      action={
        borders.length < MAX_BORDERS && (
          <IconButton
            icon="plus"
            label="Add border"
            onClick={() => onChange([...borders, DEFAULT_BORDER])}
          />
        )
      }
    >
      {/* The topmost border is listed first, like fills; in the data it comes last. */}
      {borders
        .map((border, i) => (
          <BorderItem
            key={i}
            border={border}
            isTop={i === borders.length - 1}
            isBottom={i === 0}
            onChange={(next, key) =>
              onChange(borders.with(i, next), key && `${i}.${key}`)
            }
            onMove={(by) =>
              onChange(borders.with(i, borders[i + by]).with(i + by, border))
            }
            onRemove={() => onChange(borders.toSpliced(i, 1))}
          />
        ))
        .reverse()}
    </Section>
  );
}
