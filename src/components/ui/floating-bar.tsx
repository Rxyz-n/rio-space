import type { ComponentProps } from "preact";

import { clsx } from "@/utils";
import { Surface } from "./surface";

/** Bar floating at the bottom of the screen; `class` says how high, e.g. "bottom-4". */
export const FloatingBar = ({
  class: inner,
  ...rest
}: ComponentProps<typeof Surface>) => (
  <Surface
    {...rest}
    class={clsx(
      "left-1/2 -translate-x-1/2 shadow-[0_8px_24px] shadow-shade/40",
      inner,
    )}
  />
);
