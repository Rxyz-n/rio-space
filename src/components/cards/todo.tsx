import { useState } from "preact/hooks";

import { Icon } from "@/components/ui/icon";
import { Popover, PopoverItem } from "@/components/ui/popover";
import { useNow } from "@/hooks/use-now";
import { TODO_FILTERS } from "@/model/constants";
import {
  byUrgency,
  dueLabel,
  lateLabel,
  matches,
  parseTask,
  taskText,
  ticketTone,
  toDate,
  toDay,
} from "@/model/todo";
import type { CardData, CardOf, Task, TodoFilter } from "@/model/types";
import { writeData } from "@/store/actions";
import { clsx, newId } from "@/utils";
import { AddBox, DeleteButton, ItemEditor, ScrollList } from "./list-parts";
import { Message } from "./message";
import {
  ALERT,
  ONE_LINE,
  PAGE_COLORS,
  SECONDARY,
  TRIMMED,
  WARNING,
} from "./styles";

const PRIORITY_COLOR = { 1: ALERT, 2: WARNING, 3: "card-accent" };
const TONE = {
  alert: "var(--alert)",
  warning: "var(--warning)",
  accent: "var(--card-accent)",
  "": "",
};
/** Shown instead of the list when the filter leaves nothing of it. */
const NONE_SHOWN = {
  all: null,
  open: <Message icon="check" title="All done" text="Nothing left to do." />,
  today: (
    <Message
      icon="sun"
      title="Nothing due today"
      text="No late tasks either."
    />
  ),
  done: (
    <Message
      icon="check"
      title="Nothing done yet"
      text="Tick a task off first."
    />
  ),
};
/** On the stub, above the day. */
const MONTH = new Intl.DateTimeFormat("en-US", { month: "short" });

interface Props {
  card: CardOf<"todo">;
}

export function Todo({ card }: Props) {
  const { tasks, filter, showTitle } = card.data;
  const now = toDay(useNow(false));
  /** Id of the task whose text is being edited. */
  const [editing, setEditing] = useState("");
  const shown = tasks.filter((t) => matches(t, filter, now)).sort(byUrgency);
  const done = tasks.filter((t) => t.done).length;

  const save = (
    change: (data: CardData["todo"]) => Partial<CardData["todo"]>,
  ) => writeData("todo", card.id, change);
  const edit = (id: string, patch: Partial<Task>) =>
    save((data) => ({
      tasks: data.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));

  const onAdd = (text: string) => {
    const task = { ...parseTask(text, now), id: newId(), done: false };
    if (!task.title) return false;
    save((data) => ({
      tasks: [...data.tasks, task],
      // A new task must not be hidden by the filter.
      filter: matches(task, data.filter, now) ? data.filter : "all",
    }));
    return true;
  };

  const ticket = (task: Task) => {
    const { title, priority, due, done } = task;
    const tone = TONE[ticketTone(task, now)];
    const late = lateLabel(due, now);
    return (
      <li
        key={task.id}
        class={clsx(
          // The two notches beside the stub are holes: the card shows through.
          "group flex h-[3.1em] flex-none rounded-[0.55em] [--notch:0.4em] [--stub:3.1em] [mask:radial-gradient(circle_at_var(--stub)_0,#0000_var(--notch),#000_calc(var(--notch)+0.5px))_top/100%_51%_no-repeat,radial-gradient(circle_at_var(--stub)_100%,#0000_var(--notch),#000_calc(var(--notch)+0.5px))_bottom/100%_51%_no-repeat]",
          tone ? "bg-(--tone)/(--faint)" : "bg-current/(--faint)",
          done && "opacity-50",
        )}
        style={tone ? { "--tone": tone } : undefined}
      >
        <span
          class={clsx(
            "grid w-(--stub) flex-none place-content-center justify-items-center border-0 border-r-[1.5px] border-dashed border-current/(--edge) leading-none",
            tone ? "bg-(--tone)/(--soft) text-(--tone)" : SECONDARY,
          )}
        >
          {due ? (
            <>
              <small
                class={clsx(
                  "text-[0.55em] font-bold tracking-[0.08em]",
                  TRIMMED,
                )}
              >
                {MONTH.format(toDate(due)).toUpperCase()}
              </small>
              <b
                class={clsx("mt-[0.12em] text-[1.05em] tabular-nums", TRIMMED)}
              >
                {toDate(due).getDate()}
              </b>
            </>
          ) : (
            <span class="opacity-50 [&>svg]:size-[1.35em]">
              <Icon name="calendar" />
            </span>
          )}
        </span>
        <span class="flex min-w-0 flex-1 items-center gap-[0.6em] py-[0.45em] pr-[0.6em] pl-[0.7em]">
          {editing === task.id ? (
            <ItemEditor
              label="Edit task"
              text={taskText(task)}
              onDone={(text) => {
                setEditing("");
                const next = parseTask(text, now);
                if (next.title) edit(task.id, next);
              }}
            />
          ) : (
            <span class={clsx("min-w-0 flex-1", TRIMMED)}>
              {(priority > 0 || due) && !done && (
                <span class="mb-[0.1em] flex gap-[0.5em] text-[0.7em] leading-[1.3] font-semibold">
                  {priority > 0 && (
                    <span
                      class={clsx(
                        "flex flex-none items-center gap-[0.25em] [&>svg]:size-[1.05em] [&>svg]:fill-current",
                        PRIORITY_COLOR[priority as keyof typeof PRIORITY_COLOR],
                      )}
                      title={`Priority ${priority}`}
                    >
                      <Icon name="flag" />P{priority}
                    </span>
                  )}
                  {/* Narrow cards only have room for one of the two. */}
                  {due && (
                    <span
                      class={clsx(
                        "min-w-0",
                        ONE_LINE,
                        late ? ALERT : SECONDARY,
                        priority > 0 && "@max-[150px]:hidden",
                      )}
                    >
                      {late || dueLabel(due, now)}
                    </span>
                  )}
                </span>
              )}
              <button
                type="button"
                class={clsx(
                  "block w-full cursor-text rounded-sm border-0 bg-transparent p-0 [text-align:inherit] focus-visible:outline-2 focus-visible:outline-current",
                  ONE_LINE,
                  done && "line-through",
                )}
                title={due ? `${title} · ${dueLabel(due, now)}` : title}
                onClick={() => setEditing(task.id)}
              >
                {title}
              </button>
            </span>
          )}
          <DeleteButton
            name={title}
            // Takes no room until shown, so that the title can be longer.
            class="-ml-[0.6em] w-0 overflow-hidden group-hover:ml-0 group-hover:w-[1.35em] focus-visible:ml-0 focus-visible:w-[1.35em]"
            onClick={() =>
              save((data) => ({
                tasks: data.tasks.filter((t) => t.id !== task.id),
              }))
            }
          />
          <Check task={task} onChange={(done) => edit(task.id, { done })} />
        </span>
      </li>
    );
  };

  return (
    <div class="flex size-full flex-col [justify-content:safe_var(--ay)] gap-[var(--gy,0.7em)] text-[length:calc(15px*var(--ts))] leading-[calc(1.35*var(--lh))]">
      {showTitle && (
        // Short cards leave the room to the list.
        <div class="flex flex-none items-center gap-[0.6em] text-[0.87em] font-bold [@container(height<150px)]:hidden">
          <span class="card-accent [&>svg]:size-[1.23em]">
            <Icon name="todo" />
          </span>
          <span class={TRIMMED}>To-do</span>
          {tasks.length > 0 && (
            <>
              <span class="ml-[0.4em] h-[0.3em] flex-1 overflow-hidden rounded-full bg-current/(--soft)">
                <span
                  class="block h-full rounded-full bg-(--card-accent)"
                  style={{ width: `${(done / tasks.length) * 100}%` }}
                />
              </span>
              <span
                class={clsx("font-semibold tabular-nums", SECONDARY, TRIMMED)}
                title={`${done} of ${tasks.length} done`}
              >
                {done}/{tasks.length}
              </span>
            </>
          )}
        </div>
      )}
      <div class="flex flex-none gap-[var(--gx,0.4em)] text-[0.93em]">
        <AddBox
          label="Add a task"
          hint="!1 to !3 sets the priority. @today, @sunday or @25/12 sets the date."
          placeholder="Add a task, ! or @ date"
          onAdd={onAdd}
        />
        <Popover
          label={`Filter: ${TODO_FILTERS[filter]}`}
          trigger={<Icon name="filter" />}
          triggerClass={clsx(
            "grid size-[2.4em] flex-none cursor-pointer place-items-center rounded-[0.6em] border-0 bg-current/(--soft) p-0 hover:bg-current/(--hover) active:bg-current/(--press) focus-visible:outline-2 focus-visible:outline-current [&>svg]:size-[1.1em]",
            // Filled in while filtering, so it doesn't only differ in color.
            filter === "all"
              ? "[&>svg]:text-(--secondary)"
              : "card-accent [&>svg]:fill-current",
          )}
          class={clsx("p-1", PAGE_COLORS)}
        >
          {(close) =>
            (Object.keys(TODO_FILTERS) as TodoFilter[]).map((key) => (
              <PopoverItem
                key={key}
                pressed={key === filter}
                onClick={() => {
                  close();
                  save(() => ({ filter: key }));
                }}
              >
                {TODO_FILTERS[key]}
              </PopoverItem>
            ))
          }
        </Popover>
      </div>
      <ScrollList class="flex min-h-0 flex-col [--in:4px] empty:hidden gap-[var(--gy,0.45em)]">
        {shown.map(ticket)}
      </ScrollList>
      {!shown.length && (
        <div class="grid min-h-0 flex-1 place-items-center overflow-hidden text-center [--ax:center]">
          {tasks.length ? (
            NONE_SHOWN[filter]
          ) : (
            <Message
              icon="todo"
              title="No tasks yet"
              text="Try “Buy milk !1 @today”"
            />
          )}
        </div>
      )}
    </div>
  );
}

interface CheckProps {
  task: Task;
  onChange: (done: boolean) => void;
}

const Check = ({ task, onChange }: CheckProps) => (
  <span class="relative size-[1.15em] flex-none">
    <input
      type="checkbox"
      // The box is drawn smaller than the area that can be clicked.
      class="peer m-0 block size-full cursor-pointer appearance-none rounded-[0.3em] border border-solid border-current/(--edge) bg-transparent after:absolute after:-inset-1 hover:border-current not-checked:active:bg-current/(--hover) checked:active:opacity-70 checked:border-(--card-accent) checked:bg-(--card-accent) focus-visible:outline-2 focus-visible:outline-current"
      aria-label={task.title}
      checked={task.done}
      onChange={(e) => onChange(e.currentTarget.checked)}
    />
    <span class="pointer-events-none absolute inset-0 grid place-items-center text-(--page-text) opacity-0 peer-checked:opacity-100 [&>svg]:size-[0.9em] [&>svg]:stroke-3">
      <Icon name="check" />
    </span>
  </span>
);
