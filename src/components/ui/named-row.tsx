import type { ComponentChildren } from "preact";

interface Props {
  name: string;
  children: ComponentChildren;
}

/** A name, then its field. The fields of rows under each other line up. */
export const NamedRow = ({ name, children }: Props) => (
  <div class="flex h-7 items-center justify-between gap-2">
    <span class="truncate text-dim">{name}</span>
    <div class="flex w-36 flex-none">{children}</div>
  </div>
);
