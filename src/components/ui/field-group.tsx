import type { ComponentChildren } from "preact";

interface Props {
  children: ComponentChildren;
}

/** One box around the fields of one thing, instead of a box each. Fields inside lose their own: see .field-group in styles/components.css. */
export const FieldGroup = ({ children }: Props) => (
  <div class="field-group overflow-clip rounded-md border border-line bg-line/30 has-[input:not([type=color]):focus-visible]:border-accent has-[input:not([type=color]):focus-visible]:ring-[3px] has-[input:not([type=color]):focus-visible]:ring-accent/50">
    {children}
  </div>
);
