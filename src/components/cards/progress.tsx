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
import { writeData } from "@/store/actions";
import { clsx, newId } from "@/utils";
import { AddBox, DeleteButton, ItemEditor, ScrollList } from "./list-parts";
import { Message } from "./message";
import { ONE_LINE, POSITIVE, SECONDARY, TRIMMED } from "./styles";

/** With more episodes than this, blocks would be too thin to count: a bar is shown instead. */
const MAX_BLOCKS = 30;
const TITLE_BUTTON =
  "rounded-sm border-0 bg-transparent p-0 [text-align:inherit] [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-current";
/** Title of a finished item, as in the To-do widget. */
const DONE = "line-through opacity-50";
/** A DeleteButton that takes no room until shown, so that the title can be longer. It cancels the gap of 0.3em beside it. */
const NO_ROOM =
  "-ml-[0.3em] w-0 overflow-hidden group-hover:ml-0 group-hover:w-[1.35em] focus-visible:ml-0 focus-visible:w-[1.35em]";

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
  const { look, items, showTitle } = card.data;
  const [editing, setEditing] = useState("");

  const save = (
    change: (data: CardData["progress"]) => Partial<CardData["progress"]>,
  ) => writeData("progress", card.id, change);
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
  const finished = items.filter(isFinished).length;
  const current = look === "next" ? currentItem(card.data) : undefined;
  return (
    <div class="flex size-full flex-col [justify-content:safe_var(--ay)] gap-[var(--gy,0.7em)] text-[length:calc(15px*var(--ts))] leading-[calc(1.35*var(--lh))]">
      {showTitle && (
        // Short cards leave the room to the list. "Up next" needs more of it.
        <div
          class={clsx(
            "flex flex-none items-center gap-[0.6em] text-[0.87em] font-bold",
            current
              ? "[@container(height<200px)]:hidden"
              : "[@container(height<150px)]:hidden",
          )}
        >
          <span class="card-accent [&>svg]:size-[1.23em]">
            <Icon name="progress" />
          </span>
          <span class={clsx("flex-1", TRIMMED)}>Progress</span>
          {finished > 0 && (
            <span
              class={clsx(
                "flex items-center gap-[0.3em] font-semibold tabular-nums [&>svg]:size-[1em]",
                SECONDARY,
              )}
              title={`${finished} of ${items.length} finished`}
            >
              <Icon name="check" />
              <span class={TRIMMED}>{finished}</span>
            </span>
          )}
        </div>
      )}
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
        <>
          {addBox}
          <ScrollList class="flex min-h-0 flex-col [--in:4px] empty:hidden gap-[var(--gy,1em)]">
            {sorted.map((item) => (
              <Row key={item.id} item={item} actions={actions} />
            ))}
          </ScrollList>
          {!items.length && (
            <div class="grid min-h-0 flex-1 place-items-center overflow-hidden text-center [--ax:center]">
              <Message
                icon="tv"
                title="Nothing here yet"
                text="Try “Frieren 8/28”"
              />
            </div>
          )}
        </>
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
    <li class="group flex flex-none items-center gap-[var(--gx,0.8em)]">
      <div class="min-w-0 flex-1">
        <div class="mb-[0.35em] flex">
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
        <div class={clsx(finished && "opacity-50")}>
          <Meter item={item} />
        </div>
      </div>
      {finished ? (
        <span
          class={clsx(
            "grid size-[max(24px,1.85em)] flex-none place-items-center [&>svg]:size-[1.15em]",
            POSITIVE,
          )}
          role="img"
          aria-label="Finished"
        >
          <Icon name="check" />
        </span>
      ) : (
        <button
          type="button"
          class="grid size-[max(24px,1.85em)] flex-none cursor-pointer place-items-center rounded-[0.5em] border-0 bg-(--card-accent)/(--soft) p-0 text-(--card-accent) hover:bg-(--card-accent)/(--hover) active:bg-(--card-accent)/(--press) focus-visible:outline-2 focus-visible:outline-current [&>svg]:size-[1.15em]"
          title="One more"
          aria-label={`One more: ${title}`}
          onClick={() => actions.onMore(item)}
        >
          <Icon name="plus" />
        </button>
      )}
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
        <DeleteButton name={item.title} class={NO_ROOM} onClick={onDelete} />
        <Count item={item} />
      </span>
    </div>
  </div>
);

interface ItemProps {
  item: ProgressItem;
}

const Count = ({ item }: ItemProps) => (
  <span
    class={clsx(
      "text-[0.9em] whitespace-nowrap tabular-nums",
      TRIMMED,
      isFinished(item) && "opacity-50",
    )}
  >
    <span class="font-semibold">{item.done}</span>
    {/* The count of a finished item is already dimmed. */}
    <span class={clsx(!isFinished(item) && SECONDARY)}>
      {" "}
      / {item.total || "?"}
    </span>
  </span>
);

/** The next block is half lit. Fades out when the total isn't known. Hidden from screen readers: the count next to it says the same. */
function Meter({ item }: ItemProps) {
  const { done, total } = item;
  if (total > 0 && total <= MAX_BLOCKS)
    return (
      <div class="flex gap-[2px]" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            class={clsx(
              "h-[0.5em] flex-1 rounded-[1.5px]",
              i < done
                ? "bg-(--card-accent)"
                : i === done
                  ? "bg-(--card-accent)/(--edge)"
                  : "bg-current/(--soft)",
            )}
          />
        ))}
      </div>
    );
  return (
    <div
      class={clsx(
        // The same shape as the blocks of the other rows.
        "h-[0.5em] overflow-hidden rounded-[1.5px]",
        total > 0 && "bg-current/(--soft)",
      )}
      aria-hidden="true"
    >
      <div
        class={clsx(
          "h-full rounded-[inherit]",
          total
            ? "bg-(--card-accent)"
            : "bg-linear-to-r from-(--card-accent) to-transparent",
        )}
        style={{ width: `${total ? (done / total) * 100 : 100}%` }}
      />
    </div>
  );
}

/** Length of the ring's circle, in the units of its viewBox. */
const AROUND = 2 * Math.PI * 42;

/** How far along an item is, as a ring that fills its parent. Fades out when the total isn't known. */
function Ring({ item }: ItemProps) {
  const { done, total } = item;
  if (!total)
    return (
      <span class="absolute inset-[3.5%] rounded-full bg-[conic-gradient(var(--card-accent),transparent)] [mask:radial-gradient(closest-side,#0000_80%,#000_81%)]" />
    );
  const finished = isFinished(item);
  // The round ends go past the arc: without a limit, the ring would close before the last one.
  const arc = finished
    ? AROUND
    : Math.min((done / total) * AROUND, AROUND - 16);
  return (
    <svg
      class="absolute inset-0 size-full -rotate-90"
      viewBox="0 0 100 100"
      fill="none"
      stroke-width="9"
      aria-hidden="true"
    >
      <circle cx="50" cy="50" r="42" class="stroke-current/(--soft)" />
      {done > 0 && (
        <circle
          cx="50"
          cy="50"
          r="42"
          class={finished ? "stroke-(--positive)" : "stroke-(--card-accent)"}
          stroke-linecap="round"
          stroke-dasharray={`${arc} ${2 * AROUND}`}
        />
      )}
    </svg>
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
  return (
    <div
      class={clsx(
        "flex min-h-0 w-full flex-1 flex-col [justify-content:safe_var(--ay)] gap-[var(--gy,0.75em)]",
        wide &&
          "@min-[330px]:grid @min-[330px]:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] @min-[330px]:gap-[var(--gx,1em)]",
      )}
    >
      <div
        class={clsx(
          "group flex min-w-0 flex-none items-center gap-[1em] @max-[170px]:flex-col @max-[170px]:text-center",
          wide &&
            "@min-[330px]:self-center [@container(width>=330px)_and_(height>=215px)]:flex-col [@container(width>=330px)_and_(height>=215px)]:text-center",
        )}
      >
        {/* Shrinks with short cards. */}
        <div
          class={clsx(
            "relative grid size-[5.4em] flex-none place-items-center text-[length:min(1em,calc(100cqh/5.4))] [--plus:max(24px,1.6em)]",
            wide &&
              "[@container(width>=330px)_and_(height>=215px)]:text-[1.3em]",
          )}
        >
          <span
            class={clsx(
              "absolute inset-0",
              // A hole around the button: the card shows through.
              !finished &&
                "[mask:radial-gradient(circle_at_84%_84%,#0000_calc(var(--plus)/2+3px),#000_calc(var(--plus)/2+3.5px))]",
            )}
          >
            <Ring item={item} />
          </span>
          <span class="text-center leading-none whitespace-nowrap">
            <span
              class="block font-semibold tabular-nums"
              // Long numbers are smaller, to stay inside the ring.
              style={{
                fontSize: `${Math.min(1.6, 4.7 / String(done).length)}em`,
              }}
            >
              {done}
            </span>
            <span
              class={clsx(
                "mt-[0.25em] block",
                total > 9999 ? "text-[0.62em]" : "text-[0.75em]",
                SECONDARY,
              )}
            >
              {total ? `of ${total}` : "so far"}
            </span>
          </span>
          {!finished && (
            <button
              type="button"
              class="absolute top-[84%] left-[84%] grid size-(--plus) -translate-1/2 cursor-pointer place-items-center rounded-full border-0 bg-(--card-accent) p-0 text-(--page-text) hover:opacity-85 active:opacity-70 focus-visible:outline-2 focus-visible:outline-current [&>svg]:size-[1.05em] [&>svg]:stroke-3"
              title="One more"
              aria-label={`One more: ${title}`}
              onClick={() => actions.onMore(item)}
            >
              <Icon name="plus" />
            </button>
          )}
        </div>
        {/* The narrowest cards only have room for the ring, unless they are tall. */}
        <div
          class={clsx(
            "min-w-0 flex-1 @max-[170px]:w-full @max-[170px]:flex-none [@container(width<170px)_and_(height<150px)]:hidden",
            wide &&
              "[@container(width>=330px)_and_(height>=215px)]:w-full [@container(width>=330px)_and_(height>=215px)]:flex-none",
          )}
        >
          <div class="flex items-start gap-[0.3em] font-semibold">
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
                  title={title}
                  onClick={() => actions.onEdit(item.id)}
                >
                  <span class="line-clamp-2">{title}</span>
                </button>
                <DeleteButton
                  name={title}
                  class={NO_ROOM}
                  onClick={() => actions.onDelete(item)}
                />
              </>
            )}
          </div>
          {finished ? (
            <div
              class={clsx(
                "text-[0.9em] font-semibold [&>svg]:mr-[0.3em] [&>svg]:inline [&>svg]:size-[1.1em] [&>svg]:align-[-0.15em]",
                POSITIVE,
              )}
            >
              <Icon name="check" />
              Finished
            </div>
          ) : (
            total > 0 && (
              <div class={clsx("text-[0.9em]", SECONDARY)}>
                {total - done} left
              </div>
            )
          )}
        </div>
      </div>
      <div
        class={clsx(
          "flex min-h-0 flex-col [justify-content:safe_var(--ay)] gap-[var(--gy,0.6em)]",
          wide
            ? "[@container(width<330px)_and_(height<170px)]:hidden"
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
