import { IconButton } from "@/components/ui/icon-button";

interface Props {
  /** What the section holds, e.g. "border". */
  name: string;
  /** Whether the card has it now. */
  present: boolean;
  onAdd: () => void;
  onDelete: () => void;
}

/** Button in the title row of a section that is either there or not: "+" adds it, "-" deletes it. */
export const AddDelete = ({ name, present, onAdd, onDelete }: Props) =>
  present ? (
    <IconButton icon="minus" label={`Delete ${name}`} onClick={onDelete} />
  ) : (
    <IconButton icon="plus" label={`Add ${name}`} onClick={onAdd} />
  );
