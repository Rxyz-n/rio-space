import type { ComponentChildren, Ref } from "preact";

import { clsx } from "@/utils";

// Based on shadcn/ui, like the other basic components in this folder. License: licenses/shadcn.txt.

const VARIANTS = {
  outline: "border border-line bg-line/30 hover:bg-line/50 active:bg-line",
  primary:
    "border-0 bg-accent font-semibold text-on-accent hover:bg-accent/90 active:bg-accent/80",
  danger:
    "border-0 bg-danger font-semibold text-on-accent hover:bg-danger/90 active:bg-danger/80",
  ghost:
    "border-0 bg-transparent text-dim hover:bg-field hover:text-ink active:bg-line active:text-ink aria-pressed:bg-field aria-pressed:text-accent aria-pressed:active:bg-line",
};
const SIZES = {
  default: "h-7 px-2.5",
  icon: "size-7 p-0",
};

interface Props {
  ref?: Ref<HTMLButtonElement>;
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  /** Layout classes within a row, e.g. "flex-1". */
  class?: string;
  /** Name for screen readers, when the button's content is only a symbol. */
  label?: string;
  title?: string;
  pressed?: boolean;
  disabled?: boolean;
  /** Id of the menu this button opens, instead of `onClick`. */
  menu?: string;
  /** Submits the form it is in, instead of `onClick`. */
  submit?: boolean;
  onClick?: () => void;
  children: ComponentChildren;
}

export function Button({
  ref,
  variant = "outline",
  size = "default",
  class: place = "",
  label,
  title,
  pressed,
  disabled,
  menu,
  submit,
  onClick,
  children,
}: Props) {
  return (
    <button
      ref={ref}
      type={submit ? "submit" : "button"}
      class={clsx(
        "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md font-medium whitespace-nowrap transition-colors motion-reduce:transition-none disabled:pointer-events-none disabled:opacity-50 focus-ring outline-offset-1",
        VARIANTS[variant],
        SIZES[size],
        place,
      )}
      title={title}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      popovertarget={menu}
      aria-haspopup={menu ? "menu" : undefined}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
