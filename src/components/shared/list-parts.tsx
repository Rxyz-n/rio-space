import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

import type { IconName } from "@/components/ui/icon";
import { Icon } from "@/components/ui/icon";
import { clsx } from "@/utils";

interface TitleRowProps {
  icon: IconName;
  /** Its margin, and when it is hidden. */
  class?: string;
  /** The name, and what goes after it. */
  children: ComponentChildren;
}

/** The title above a list, after its icon. */
export const TitleRow = ({ icon, class: layout, children }: TitleRowProps) => (
  <div
    class={clsx(
      "flex flex-none items-center gap-[0.6em] text-[0.87em] font-bold",
      layout,
    )}
  >
    <span class="card-accent [&>svg]:size-[1.23em]">
      <Icon name={icon} />
    </span>
    {children}
  </div>
);

interface ScrollListProps {
  class: string;
  style?: Record<string, string | undefined>;
  children: ComponentChildren;
}

/** A list that scrolls when it is too long. The 6px scrollbar sits in the card's padding, away from the text. Without padding, the items are made narrower instead. `--in`: room on the other sides for the accents of trimmed text, which would be cut off; the items stay where they are. */
export const ScrollList = ({
  class: layout,
  style,
  children,
}: ScrollListProps) => (
  <ul
    class={clsx(
      "m-[calc(-1*var(--in,0px))] mr-0 w-[calc(100%+var(--out)+var(--in,0px))] list-none overflow-x-hidden overflow-y-auto p-[var(--in,0px)] pr-[max(4px,var(--out)-6px)] [--out:min(12px,var(--pr))] [scrollbar-gutter:stable] slim-scrollbar",
      layout,
    )}
    style={style}
  >
    {children}
  </ul>
);

// The rest is shared by the widgets whose list is edited right on the card: To-do, Progress and Habits.

/** A title that is edited when pressed. */
export const TITLE_BUTTON =
  "rounded-sm border-0 bg-transparent p-0 [text-align:inherit] [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-current";
/** A DeleteButton that takes no room until shown, so that the title can be longer. It cancels the gap of 0.3em beside it. */
export const NO_ROOM =
  "-ml-[0.3em] w-0 overflow-hidden group-hover:ml-0 group-hover:w-[1.35em] focus-visible:ml-0 focus-visible:w-[1.35em]";

interface AddBoxProps {
  label: string;
  /** Tooltip: what can be typed. */
  hint: string;
  placeholder: string;
  /** Returns whether the text was added, so the box can be emptied. */
  onAdd: (text: string) => boolean;
  /** Shown below a text that wasn't added: what it lacks. */
  missing?: string;
}

export function AddBox({
  label,
  hint,
  placeholder,
  onAdd,
  missing,
}: AddBoxProps) {
  const [refused, setRefused] = useState(false);
  const onSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const text = new FormData(form).get("text")!.toString();
    if (onAdd(text)) form.reset();
    else setRefused(text !== "");
  };
  return (
    <form
      class="relative flex h-[2.4em] min-w-0 flex-1 items-center gap-[0.5em] rounded-[0.6em] bg-current/(--soft) px-[0.6em] [&>svg]:size-[1.3em] [&>svg]:flex-none [&>svg]:text-(--secondary)"
      onSubmit={onSubmit}
    >
      <Icon name="plus" />
      <input
        class="h-full min-w-0 flex-1 border-0 bg-transparent p-0 outline-none placeholder:text-(--secondary)"
        name="text"
        aria-label={label}
        title={hint}
        placeholder={placeholder}
        autocomplete="off"
        spellcheck={false}
        onInput={() => setRefused(false)}
      />
      {refused && missing && (
        <span
          // Over the list, so that nothing moves.
          class="absolute top-full left-0 z-1 mt-[0.3em] rounded-[0.5em] border border-solid border-(--warning) bg-(--page-card) px-[0.6em] py-[0.25em] text-[0.87em] text-(--page-text)"
          role="alert"
        >
          {missing}
        </span>
      )}
    </form>
  );
}

interface ItemEditorProps {
  label: string;
  text: string;
  onDone: (text: string) => void;
}

/** Enter or a click outside saves, Esc cancels. */
export function ItemEditor({ label, text, onDone }: ItemEditorProps) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current!.focus(), []);
  return (
    <input
      ref={input}
      class="min-w-0 flex-1 rounded-sm border-0 bg-current/(--soft) p-0 outline-none"
      aria-label={label}
      defaultValue={text}
      autocomplete="off"
      spellcheck={false}
      onKeyDown={(e) => {
        if (e.key === "Escape") e.currentTarget.value = text;
        if (e.key === "Escape" || (e.key === "Enter" && !e.isComposing))
          e.currentTarget.blur();
      }}
      onBlur={(e) => onDone(e.currentTarget.value)}
    />
  );
}

interface DeleteButtonProps {
  /** Title of the item it deletes. */
  name: string;
  onClick: () => void;
  class?: string;
}

/** Shown while the pointer is over the item, which needs the class "group". */
export const DeleteButton = ({
  name,
  onClick,
  class: extra,
}: DeleteButtonProps) => (
  <button
    type="button"
    class={clsx(
      "grid size-[1.35em] flex-none cursor-pointer place-items-center rounded-sm border-0 bg-transparent p-0 opacity-0 group-hover:opacity-70 hover:bg-current/(--soft) hover:opacity-100 active:bg-current/(--hover) focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-current [&>svg]:size-[1em]",
      extra,
    )}
    title="Delete"
    aria-label={`Delete ${name}`}
    onClick={onClick}
  >
    <Icon name="close" />
  </button>
);
