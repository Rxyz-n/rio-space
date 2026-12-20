import type { ComponentChildren } from "preact";

import { IconButton } from "./icon-button";

interface Props {
  title: string;
  action?: ComponentChildren;
  /** Set while the card has something here that its component doesn't: marks the section and offers to go back. */
  onReset?: () => void;
  /** Whose look `onReset` brings back, for its tooltip. */
  resetTo?: string;
  children?: ComponentChildren;
}

export function Section({
  title,
  action,
  onReset,
  resetTo = "the component's",
  children,
}: Props) {
  return (
    <section class="flex flex-col gap-2 px-3 py-2.5">
      <div class="flex h-7 items-center justify-between">
        <h3 class="m-0 flex items-center gap-1.5 text-[13px] font-semibold">
          {title}
          {onReset && (
            <span
              class="size-1.5 rounded-full bg-accent"
              role="img"
              aria-label="changed on this card"
            />
          )}
        </h3>
        <div class="flex">
          {onReset && (
            <IconButton
              icon="reset"
              label={`Reset ${title.toLowerCase()} to ${resetTo}`}
              onClick={onReset}
            />
          )}
          {action}
        </div>
      </div>
      {children}
    </section>
  );
}
