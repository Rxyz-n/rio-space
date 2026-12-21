import { IconButton } from "@/components/ui/icon-button";
import { Section } from "@/components/ui/section";
import { DEFAULT_SHADOW, MAX_SHADOWS } from "@/model/constants";
import type { Shadow } from "@/model/types";
import { ShadowItem } from "./shadow-item";

interface Props {
  shadows: Shadow[];
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (shadows: Shadow[], key?: string) => void;
  /** See Section. */
  onReset?: () => void;
}

export function ShadowSection({ shadows, onChange, onReset }: Props) {
  return (
    <Section
      title="Shadow"
      onReset={onReset}
      action={
        shadows.length < MAX_SHADOWS && (
          <IconButton
            icon="plus"
            label="Add shadow"
            onClick={() => onChange([...shadows, DEFAULT_SHADOW])}
          />
        )
      }
    >
      {/* The topmost shadow is listed first, like fills; in the data it comes last. */}
      {shadows
        .map((shadow, i) => (
          <ShadowItem
            key={i}
            shadow={shadow}
            isTop={i === shadows.length - 1}
            isBottom={i === 0}
            onChange={(next, key) =>
              onChange(shadows.with(i, next), key && `${i}.${key}`)
            }
            onMove={(by) =>
              onChange(shadows.with(i, shadows[i + by]).with(i + by, shadow))
            }
            onRemove={() => onChange(shadows.toSpliced(i, 1))}
          />
        ))
        .reverse()}
    </Section>
  );
}
