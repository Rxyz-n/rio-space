import type { ComponentChildren } from "preact";
import { useState } from "preact/hooks";

import { FieldGroup } from "@/components/ui/field-group";
import { IconButton } from "@/components/ui/icon-button";
import { Heading, ResetButton } from "@/components/ui/section";
import { loadUi, saveUi } from "@/services/platform";

interface Props {
  title: string;
  /** Where the lock of this card or page is remembered. */
  lockKey: string;
  /** Tooltip of the lock. */
  lockLabel: string;
  /** Whether every number is the same. */
  same: boolean;
  /** Makes them all the same, as the first. */
  onEven: () => void;
  /** The field that changes them all, in the row while locked. */
  one: ComponentChildren;
  /** A field for each alone, under the row otherwise. */
  each: ComponentChildren;
  /** See Section. */
  onReset?: () => void;
}

/** Numbers that are usually all the same, like the four sides of the padding: one line with one field while locked. Locked from the start if they are the same then; after that only by the user, which makes them the same. */
export function LockRow({
  title,
  lockKey,
  lockLabel,
  same,
  onEven,
  one,
  each,
  onReset,
}: Props) {
  // Read on each render: a drag on the page may have changed it, and each card has its own.
  const on = loadUi(lockKey, true);
  const [, redraw] = useState({});
  const setOn = (next: boolean) => {
    saveUi(lockKey, next);
    redraw({});
  };
  // Not while they differ, as the padding of a new Pixel pet, or after an undo.
  const locked = on && same;
  // Once one is changed alone, or they would lock by themselves when they become the same.
  const unlock = () => on && setOn(false);
  const toggle = () => {
    setOn(!locked);
    if (!locked && !same) onEven();
  };
  return (
    <div class="flex flex-col gap-2">
      <div class="flex h-7 items-center gap-1">
        <Heading title={title} onReset={onReset} class="flex-1" />
        <ResetButton title={title} onReset={onReset} />
        {locked && <div class="flex w-24">{one}</div>}
        <IconButton
          icon={locked ? "lock" : "unlock"}
          label={lockLabel}
          pressed={locked}
          onClick={toggle}
        />
      </div>
      {!locked && (
        <div onFocusIn={unlock} onPointerDown={unlock}>
          <FieldGroup>
            <div class="field-cells">{each}</div>
          </FieldGroup>
        </div>
      )}
    </div>
  );
}
