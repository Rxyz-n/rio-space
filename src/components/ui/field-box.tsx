import type { ComponentChildren } from "preact";

import { clsx } from "@/utils";

interface Props {
  /** "label" when clicking anywhere in the box should click the input inside. */
  as?: "div" | "label";
  /** Tooltip. */
  label?: string;
  /** Layout classes for the inside, e.g. "gap-2 pl-1". */
  class?: string;
  children: ComponentChildren;
}

/** Box around an input in the properties panel. */
export const FieldBox = ({
  as: Tag = "div",
  label,
  class: inner = "",
  children,
}: Props) => (
  <Tag
    class={clsx(
      "field flex h-7 min-w-0 flex-1 items-center rounded-md border border-line bg-line/30 has-[input:not([type=color]):focus-visible]:border-accent has-[input:not([type=color]):focus-visible]:ring-[3px] has-[input:not([type=color]):focus-visible]:ring-accent/50",
      inner,
    )}
    title={label}
  >
    {children}
  </Tag>
);
