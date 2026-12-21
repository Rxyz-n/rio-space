import type { ComponentChildren } from "preact";
import { useState } from "preact/hooks";

import { FieldGroup } from "@/components/ui/field-group";
import { IconButton } from "@/components/ui/icon-button";

interface Props {
  title: string;
  locked: boolean;
  /** Tooltip of the lock. */
  lockLabel: string;
  onLock: (locked: boolean) => void;
  /** Whether every number is the same. */
  same: boolean;
  /** The field that changes them all, in the row while locked and they are the same. */
  one: ComponentChildren;
  /** A field for each, under the row otherwise. */
  each: ComponentChildren;
  /** See Section. */
  onReset?: () => void;
}

/** Numbers that are usually all the same, like the four sides of the padding: one line with one field while locked. */
export function LockRow({
  title,
  locked,
  lockLabel,
  onLock,
  same,
  one,
  each,
  onReset,
}: Props) {
  // While a field under the row is typed in or dragged, it stays even once the numbers become the same, or the field would go away under the hand.
  const [focused, setFocused] = useState(false);
  const [held, setHeld] = useState(false);
  const short = locked && same && !focused && !held;
  return (
    <div class="flex flex-col gap-2">
      <div class="flex h-7 items-center gap-1">
        <h3 class="m-0 flex flex-1 items-center gap-1.5 text-[13px] font-semibold">
          {title}
          {onReset && (
            <span
              class="size-1.5 rounded-full bg-accent"
              role="img"
              aria-label="changed on this card"
            />
          )}
        </h3>
        {onReset && (
          <IconButton
            icon="reset"
            label={`Reset ${title.toLowerCase()} to the component's`}
            onClick={onReset}
          />
        )}
        {short && <div class="flex w-24">{one}</div>}
        <IconButton
          icon={locked ? "lock" : "unlock"}
          label={lockLabel}
          pressed={locked}
          onClick={() => onLock(!locked)}
        />
      </div>
      {!short && (
        <div
          onFocusIn={() => setFocused(true)}
          onFocusOut={() => setFocused(false)}
          onGotPointerCapture={() => setHeld(true)}
          onLostPointerCapture={() => setHeld(false)}
        >
          <FieldGroup>
            <div class="field-cells">{each}</div>
          </FieldGroup>
        </div>
      )}
    </div>
  );
}
