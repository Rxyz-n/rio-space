import type { ComponentChildren } from "preact";

import { FieldBox } from "./field-box";
import { FileInput } from "./file-input";

interface Props {
  /** Accepted file types, e.g. "image/*". */
  accept: string;
  /** Whether several files can be picked at once. */
  multiple?: boolean;
  disabled?: boolean;
  onPick: (files: File[]) => void;
  children: ComponentChildren;
}

/** Field that opens a file picker when clicked. */
export const FileField = ({ children, ...input }: Props) => (
  <FieldBox
    as="label"
    class="cursor-pointer gap-2 pl-1 hover:bg-line/50 active:bg-line has-disabled:pointer-events-none has-disabled:opacity-50"
  >
    {children}
    <FileInput {...input} />
  </FieldBox>
);
