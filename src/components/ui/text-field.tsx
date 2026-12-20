import { FieldBox } from "./field-box";
import { FieldInput } from "./field-input";

interface Props {
  /** Full name, for screen readers and the tooltip. */
  label: string;
  /** Short text inside the field. */
  tag: string;
  value: string;
  placeholder?: string;
  /** Normalizes the typed text; null if it's invalid, in which case the field reverts. */
  read?: (text: string) => string | null;
  onChange: (text: string) => void;
}

export const TextField = ({
  label,
  tag,
  value,
  placeholder,
  read = (text) => text.trim(),
  onChange,
}: Props) => (
  <FieldBox label={label}>
    <span class="flex-none px-2 text-dim select-none">{tag}</span>
    <FieldInput
      class="pr-2"
      label={label}
      value={value}
      placeholder={placeholder}
      read={read}
      onCommit={onChange}
    />
  </FieldBox>
);
