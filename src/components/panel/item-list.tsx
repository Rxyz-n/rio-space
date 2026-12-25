import { clsx } from "@/utils";

interface Props {
  /** What an item is, in the labels: "city", "phrase". */
  name: string;
  /** What they are together: "Cities". */
  label: string;
  items: { id: string; text: string }[];
  /** Shown, paler, for an item without text. */
  empty?: string;
  /** Id of the item being edited, "" for none. */
  edited: string;
  onEdit: (id: string) => void;
}

/** A list of items, one of which is edited at a time, below the list. Pressing it again stops editing it. */
export const ItemList = ({
  name,
  label,
  items,
  empty,
  edited,
  onEdit,
}: Props) =>
  items.length > 0 && (
    <ul class="m-0 grid list-none gap-1 p-0" aria-label={label}>
      {items.map(({ id, text }, i) => (
        <li key={id}>
          <button
            type="button"
            class={clsx(
              "flex h-7 w-full min-w-0 cursor-pointer items-center rounded-md border border-solid border-line bg-line/30 px-2 text-left text-ink hover:border-dim active:opacity-80 focus-ring focus-visible:outline-offset-2",
              id === edited && "outline-2 outline-accent",
            )}
            aria-label={`Edit ${name} ${i + 1}: ${text || "empty"}`}
            aria-pressed={id === edited}
            onClick={() => onEdit(id === edited ? "" : id)}
          >
            <span class={clsx("truncate", !text && "text-dim")}>
              {text || empty}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
