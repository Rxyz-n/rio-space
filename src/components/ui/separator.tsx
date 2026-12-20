import { clsx } from "@/utils";

interface Props {
  /** Extra classes, e.g. margins or another color. */
  class?: string;
}

/** Horizontal line between the parts of a panel. The color is in :where() so that one from `class` always wins. */
export const Separator = ({ class: extra = "" }: Props) => (
  <hr
    class={clsx(
      "m-0 h-px flex-none border-0 text-inherit [:where(&)]:bg-line",
      extra,
    )}
  />
);
