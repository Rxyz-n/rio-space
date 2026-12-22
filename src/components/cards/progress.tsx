import type { ComponentChildren } from "preact";
import { useState } from "preact/hooks";

import { Icon } from "@/components/ui/icon";
import {
  currentItem,
  isFinished,
  itemText,
  oneMore,
  parseItem,
  unfinishedFirst,
} from "@/model/progress";
import type { CardData, CardOf, ProgressItem } from "@/model/types";
import { write } from "@/store";
import { clsx, newId } from "@/utils";
import { AddBox, DeleteButton, ItemEditor, ScrollList } from "./list-parts";
import { BUTTON } from "./message";
import { ONE_LINE, SECONDARY, TRIMMED } from "./styles";

/** With more episodes than this, blocks would be too thin to count: a bar is shown instead. */
const MAX_BLOCKS = 30;
const TITLE_BUTTON =
  "rounded-sm border-0 bg-transparent p-0 [text-align:inherit] [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-current";
/** Title of a finished item, as in the To-do widget. */
const DONE = "line-through opacity-50";
/** "One more" or "Finished", beside the large number: a square when there is only room for the icon. */
const ACTION =
  "flex h-[max(24px,2.1em)] flex-none items-center justify-center gap-[0.4em] text-[0.93em] font-semibold whitespace-nowrap [&>svg]:size-[1.1em] [@container(width<16em)]:w-[max(24px,2.1em)]";

/** What can be done to an item. */
interface Actions {
  /** Id of the item whose text is being edited. */
  editing: string;
  onEdit: (id: string) => void;
  onEdited: (item: ProgressItem, text: string) => void;
  onMore: (item: ProgressItem) => void;
  onDelete: (item: ProgressItem) => void;
}

interface Props {
  card: CardOf<"progress">;
}

export function Progress({ card }: Props) {
  const { look, items } = card.data;
  const [editing, setEditing] = useState("");

  const save = (
    change: (data: CardData["progress"]) => Partial<CardData["progress"]>,
  ) =>
    write((doc) => ({
      ...doc,
      cards: doc.cards.map((c) =>
        c.id === card.id && c.type === "progress"
          ? { ...c, data: { ...c.data, ...change(c.data) } }
          : c,
      ),
    }));
  const update = (
    id: string,
    change: (item: ProgressItem) => Partial<ProgressItem>,
  ) =>
    save((data) => ({
      items: data.items.map((i) => (i.id === id ? { ...i, ...change(i) } : i)),
    }));

  const actions: Actions = {
    editing,
    onEdit: setEditing,
    onEdited: ({ id }, text) => {
      setEditing("");
      const next = parseItem(text);
      if (next.title) update(id, () => next);
    },
    onMore: ({ id }) => update(id, (i) => ({ done: oneMore(i) })),
    onDelete: ({ id }) =>
      save((data) => ({ items: data.items.filter((i) => i.id !== id) })),
  };
  const addBox = (
    // Short cards leave the room to the list, unless there is nothing in it yet.
    <div
      class={clsx(
        "flex flex-none text-[0.93em]",
        items.length > 0 && "[@container(height<150px)]:hidden",
      )}
    >
      <AddBox
        label="Add a title"
        hint="8/12 at the end is how far you are. 8/? if you don't know the total."
        placeholder="Add a title, 8/12"
        onAdd={(text) => {
          const item = { ...parseItem(text), id: newId() };
          if (!item.title) return false;
          save((data) => ({ items: [...data.items, item] }));
          return true;
        }}
      />
    </div>
  );

  const sorted = unfinishedFirst(items);
  const current = look === "next" ? currentItem(card.data) : undefined;
  return (
    <div class="size-full text-[length:calc(15px*var(--ts))] leading-[calc(1.35*var(--lh))]">
      {current ? (
        <UpNext
          item={current}
          others={sorted.filter((i) => i !== current)}
          actions={{
            ...actions,
            // Chosen from now on, so it stays in place once finished.
            onMore: (item) => {
              save(() => ({ current: item.id }));
              actions.onMore(item);
            },
          }}
          onPick={({ id }) => save(() => ({ current: id }))}
        >
          {addBox}
        </UpNext>
      ) : (
        <div class="flex size-full flex-col [justify-content:safe_var(--ay)] gap-[var(--gy,0.75em)]">
          {addBox}
          <ScrollList class="flex min-h-0 flex-col [--in:4px] empty:hidden gap-[var(--gy,0.8em)]">
            {sorted.map((item) => (
              <Row key={item.id} item={item} actions={actions} />
            ))}
          </ScrollList>
        </div>
      )}
    </div>
  );
}

interface RowProps {
  item: ProgressItem;
  actions: Actions;
}

function Row({ item, actions }: RowProps) {
  const { title } = item;
  const finished = isFinished(item);
  return (
    <li class="group grid flex-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-[var(--gx,0.7em)] gap-y-[0.35em]">
      <div class="flex min-w-0">
        {actions.editing === item.id ? (
          <ItemEditor
            label="Edit title"
            text={itemText(item)}
            onDone={(text) => actions.onEdited(item, text)}
          />
        ) : (
          <TitleLine
            item={item}
            class="cursor-text"
            onClick={() => actions.onEdit(item.id)}
            onDelete={() => actions.onDelete(item)}
          />
        )}
      </div>
      <span>
        {finished ? (
          <span
            class="grid size-[max(24px,1.75em)] place-items-center [&>svg]:size-[1.1em]"
            role="img"
            aria-label="Finished"
          >
            <Icon name="check" />
          </span>
        ) : (
          <button
            type="button"
            class={clsx(
              BUTTON,
              "grid size-[max(24px,1.75em)] place-items-center p-0 [&>svg]:size-[1.1em]",
            )}
            title="One more"
            aria-label={`One more: ${title}`}
            onClick={() => actions.onMore(item)}
          >
            <Icon name="plus" />
          </button>
        )}
      </span>
      <div class={clsx("col-span-2", finished && "opacity-50")}>
        <Meter item={item} blocks />
      </div>
    </li>
  );
}

interface TitleLineProps {
  item: ProgressItem;
  class: string;
  onClick: () => void;
  onDelete: () => void;
}

/** A title, on one line, and its count. Without much room, the count goes below the title: the width that decides is this line's own, as it can be in a column of the card. */
const TitleLine = ({
  item,
  class: extra,
  onClick,
  onDelete,
}: TitleLineProps) => (
  <div class="@container min-w-0 flex-1">
    <div class="flex items-center gap-x-[0.6em] [@container(width<11em)]:flex-col [@container(width<11em)]:items-stretch">
      <button
        type="button"
        class={clsx(
          TITLE_BUTTON,
          "min-w-0 flex-1",
          ONE_LINE,
          TRIMMED,
          isFinished(item) && DONE,
          extra,
        )}
        title={item.title}
        onClick={onClick}
      >
        {item.title}
      </button>
      <span class="flex flex-none items-center gap-[0.3em] [@container(width<11em)]:flex-row-reverse [@container(width<11em)]:[justify-content:flex-end]">
        <DeleteButton name={item.title} onClick={onDelete} />
        <Count item={item} />
      </span>
    </div>
  </div>
);

interface CountProps {
  item: ProgressItem;
}

const Count = ({ item }: CountProps) => (
  <span
    class={clsx(
      "text-[0.9em] whitespace-nowrap tabular-nums",
      TRIMMED,
      isFinished(item) && "opacity-50",
    )}
  >
    {item.done}
    {item.total > 0 && (
      // The count of a finished item is already dimmed.
      <span class={clsx(!isFinished(item) && SECONDARY)}> / {item.total}</span>
    )}
  </span>
);

/** Empty when the total isn't known. Hidden from screen readers: the count next to it says the same. */
function Meter({ item, blocks }: { item: ProgressItem; blocks: boolean }) {
  const { done, total } = item;
  if (blocks && total > 0 && total <= MAX_BLOCKS)
    return (
      <div class="flex gap-[2px]" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            class={clsx(
              "h-[0.5em] flex-1 rounded-[1.5px]",
              i < done ? "card-accent bg-current" : "bg-current/16",
            )}
          />
        ))}
      </div>
    );
  return (
    <div
      class={clsx(
        "overflow-hidden bg-current/16",
        // The same shape as the blocks of the other rows.
        blocks ? "h-[0.5em] rounded-[1.5px]" : "h-[4px] rounded-full",
      )}
      aria-hidden="true"
    >
      <div
        class="card-accent h-full rounded-[inherit] bg-current"
        style={{ width: `${total && (done / total) * 100}%` }}
      />
    </div>
  );
}

interface UpNextProps {
  /** The one shown large. */
  item: ProgressItem;
  others: ProgressItem[];
  actions: Actions;
  onPick: (item: ProgressItem) => void;
  /** The box to add a title, above the others. */
  children: ComponentChildren;
}

/** One title large, the others below it, or beside it on wide cards. Cards too small for both only show the large one. */
function UpNext({ item, others, actions, onPick, children }: UpNextProps) {
  const { title, done, total } = item;
  const finished = isFinished(item);
  const wide = others.length > 0;
  const words = total ? `of ${total}` : "so far";
  return (
    <div
      class={clsx(
        "flex size-full flex-col [justify-content:safe_var(--ay)] gap-[var(--gy,0.75em)]",
        wide &&
          "@min-[330px]:grid @min-[330px]:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] @min-[330px]:gap-[calc(var(--gx,2.4em)/2)]",
      )}
    >
      <div
        class={clsx(
          "group flex min-w-0 flex-none flex-col",
          wide && "@min-[330px]:[align-self:var(--ay)]",
        )}
      >
        <div class="flex items-start gap-[0.6em] font-semibold">
          {actions.editing === item.id ? (
            <ItemEditor
              label="Edit title"
              text={itemText(item)}
              onDone={(text) => actions.onEdited(item, text)}
            />
          ) : (
            <>
              <button
                type="button"
                class={clsx(TITLE_BUTTON, "min-w-0 flex-1 cursor-text")}
                title="Edit"
                onClick={() => actions.onEdit(item.id)}
              >
                {/* Cut short, or a long title would push the button out of the card. Trimmed only above: below, the accents of the line cut off would show. The padding keeps the accents above in the box that clips. */}
                <span class="line-clamp-2 [@container_style(--trim)]:-mt-[0.4em] [@container_style(--trim)]:pt-[0.4em] [@container_style(--trim)]:[text-box:trim-start_cap_alphabetic]">
                  {title}
                </span>
              </button>
              <DeleteButton
                name={title}
                onClick={() => actions.onDelete(item)}
              />
            </>
          )}
        </div>
        <div
          class={clsx(
            "@container [--most:2.9em] [@container(height<90px)]:[--most:2em]",
            wide &&
              "[@container(width>=330px)_and_(height>=150px)]:[--most:4.6em]",
          )}
        >
          {/* --button: room for the button, which is only an icon when this row is narrow. */}
          <div class="flex items-end gap-[0.6em] [--button:7.6em] [@container(width<16em)]:[--button:2.7em]">
            <div class="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-[0.35em] [justify-content:var(--ax)]">
              <span
                class={clsx(
                  "text-[length:clamp(1.4em,calc((100cqw-var(--button)-var(--words))/(var(--digits)*0.64)),var(--most))] leading-[calc(1.1*var(--lh))] font-semibold tabular-nums",
                  TRIMMED,
                )}
                // Estimated width of the words in em, so they fit beside the number.
                style={{
                  "--digits": String(done).length,
                  "--words": `${words.length * 0.55 + 0.35}em`,
                }}
              >
                {done}
              </span>
              <span class={clsx("whitespace-nowrap", SECONDARY, TRIMMED)}>
                {words}
              </span>
            </div>
            {finished ? (
              <div class={ACTION} role="img" aria-label="Finished">
                <Icon name="check" />
                <span class="[@container(width<16em)]:hidden">Finished</span>
              </div>
            ) : (
              <button
                type="button"
                class={clsx(
                  BUTTON,
                  ACTION,
                  "px-[0.75em] py-0 [@container(width<16em)]:px-0",
                )}
                title="One more"
                aria-label={`One more: ${title}`}
                onClick={() => actions.onMore(item)}
              >
                <Icon name="plus" />
                <span class="[@container(width<16em)]:hidden">One more</span>
              </button>
            )}
          </div>
        </div>
        {total > 0 && (
          <div class="mt-[0.4em]">
            <Meter item={item} blocks={false} />
          </div>
        )}
      </div>
      <div
        class={clsx(
          "flex min-h-0 flex-col [justify-content:safe_var(--ay)] gap-[var(--gy,0.6em)]",
          wide
            ? "border-0 border-solid border-current/18 @min-[330px]:border-l @min-[330px]:pl-[calc(var(--gx,2.4em)/2)] [@container(width<330px)_and_(height<170px)]:hidden"
            : "[@container(height<170px)]:hidden",
        )}
      >
        {children}
        <ScrollList class="flex min-h-0 flex-col [--in:4px] empty:hidden gap-[var(--gy,0.35em)]">
          {others.map((other) => (
            <li key={other.id} class="group flex flex-none">
              <TitleLine
                item={other}
                class="min-h-[24px] cursor-pointer hover:underline"
                onClick={() => onPick(other)}
                onDelete={() => actions.onDelete(other)}
              />
            </li>
          ))}
        </ScrollList>
      </div>
    </div>
  );
}
