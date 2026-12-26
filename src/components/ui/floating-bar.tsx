import type { ComponentProps } from "preact";

import { clsx } from "@/utils";
import { SURFACE } from "./surface";

interface Props extends Omit<ComponentProps<"div">, "class"> {
  class: string;
}

/** Bar floating at the bottom of the screen; `class` says how high, e.g. "bottom-4". */
export const FloatingBar = ({ class: place, ...rest }: Props) => (
  <div
    {...rest}
    class={clsx(
      SURFACE,
      "left-1/2 -translate-x-1/2 shadow-[0_8px_24px] shadow-shade/40 transition-[opacity,scale] duration-150 ease-out motion-reduce:transition-none",
      place,
    )}
  />
);
