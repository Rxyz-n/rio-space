interface Props {
  /** Accepted file types, e.g. "image/*". */
  accept: string;
  /** Whether several files can be picked at once. */
  multiple?: boolean;
  disabled?: boolean;
  onPick: (files: File[]) => void;
}

/** Opens a file picker when the <label> around it is clicked. Invisible: the label is what shows. */
export const FileInput = ({ onPick, ...rest }: Props) => (
  <input
    {...rest}
    type="file"
    class="sr-only"
    onChange={(e) => {
      const files = [...(e.currentTarget.files ?? [])];
      e.currentTarget.value = "";
      if (files.length) onPick(files);
    }}
  />
);
