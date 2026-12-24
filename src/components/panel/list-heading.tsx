import { IconButton } from "@/components/ui/icon-button";

interface Props {
  title: string;
  /** What the button adds, e.g. "site". */
  item: string;
  onAdd: () => void;
}

/** The name of a list in a section, with a button to add an item. */
export const ListHeading = ({ title, item, onAdd }: Props) => (
  <div class="mt-0.5 flex h-7 items-center justify-between text-dim">
    {title}
    <IconButton icon="plus" label={`Add ${item}`} onClick={onAdd} />
  </div>
);
