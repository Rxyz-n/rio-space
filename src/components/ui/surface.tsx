import type { ComponentProps } from "preact";

import { clsx } from "@/utils";

/** Look of a surface, for elements that appear and leave in their own way, like a dialog. */
export const SURFACE =
  "fixed rounded-[10px] border border-line bg-panel font-ui text-[13px]/[1.4] text-ink";

interface Props extends Omit<ComponentProps<"div">, "class"> {
  /** Classes for position, shadow and inner layout only. */
  class: string;
}

/** Background of everything that floats above the frame: properties panel, toolbar, toast. */
export const Surface = ({ class: place, ...rest }: Props) => (
  <div
    {...rest}
    class={clsx(
      SURFACE,
      "transition-[opacity,scale] duration-150 ease-out motion-reduce:transition-none",
      place,
    )}
  />
);
