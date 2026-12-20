import type { ComponentChildren } from "preact";

interface Props {
  children: ComponentChildren;
}

/** Two equal columns of fields. */
export const FieldGrid = ({ children }: Props) => (
  <div class="grid grid-cols-2 gap-2">{children}</div>
);
