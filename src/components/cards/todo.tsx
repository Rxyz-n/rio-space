import { useState } from "preact/hooks";

import { Icon } from "@/components/ui/icon";
import { Popover, PopoverItem } from "@/components/ui/popover";
import { useNow } from "@/hooks/use-now";
import { TODO_FILTERS } from "@/model/constants";
import {
  byUrgency,
  dueLabel,
  matches,
  parseTask,
  taskText,
  toDay,
} from "@/model/todo";
import type { CardData, CardOf, Task, TodoFilter } from "@/model/types";
import { write } from "@/store";
import { clsx, newId } from "@/utils";
import { AddBox, DeleteButton, ItemEditor, ScrollList } from "./list-parts";
import { ALERT, SECONDARY, WARNING } from "./styles";

const PRIORITY_COLOR = { 1: ALERT, 2: WARNING, 3: SECONDARY };

interface Props {
  card: CardOf<"todo">;
}

export function Todo({ card }: Props) {
  const { tasks, filter } = card.data;
  const now = toDay(useNow(false));
  /** Id of the task whose text is being edited. */
  const [editing, setEditing] = useState("");
  const shown = tasks.filter((t) => matches(t, filter, now)).sort(byUrgency);
  const open = tasks.filter((t) => !t.done).length;

  const save = (
    change: (data: CardData["todo"]) => Partial<CardData["todo"]>,
  ) =>
    write((doc) => ({
      ...doc,
      cards: doc.cards.map((c) =>
        c.id === card.id && c.type === "todo"
          ? { ...c, data: { ...c.data, ...change(c.data) } }
          : c,
      ),
    }));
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

  return (
    <div class="flex size-full flex-col [justify-content:safe_var(--ay)] gap-[var(--gy,0.7em)] text-[length:calc(15px*var(--ts))] leading-[calc(1.35*var(--lh))]">
      <div class="flex flex-none gap-[var(--gx,0.4em)] text-[0.93em]">
        <AddBox
          label="Add a task"
          hint="!1 to !3 sets the priority. @today, @sunday or @25/12 sets the date."
          placeholder="Add a task, ! or @ date"
          onAdd={onAdd}
        >
          {open > 0 && (
            <span
              class="card-accent text-[0.85em] font-semibold tabular-nums"
              title={`${open} to do`}
            >
              {open}
            </span>
          )}
        </AddBox>
        <Popover
          label={`Filter: ${TODO_FILTERS[filter]}`}
          trigger={<Icon name="filter" />}
          triggerClass={clsx(
            "grid size-[2.4em] flex-none cursor-pointer place-items-center rounded-[0.6em] border-0 bg-current/10 p-0 hover:bg-current/20 active:bg-current/25 focus-visible:outline-2 focus-visible:outline-current [&>svg]:size-[1.1em]",
            // Filled in while filtering, so it doesn't only differ in color.
            filter === "all"
              ? "[&>svg]:text-(--secondary)"
              : "card-accent [&>svg]:fill-current",
          )}
          class="p-1"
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
      <ScrollList class="flex min-h-0 flex-col [--in:4px] empty:hidden gap-[var(--gy,0.7em)]">
        {shown.map((task) => (
          <li
            key={task.id}
            class="group flex flex-none items-start gap-[0.6em]"
          >
            <Check task={task} onChange={(done) => edit(task.id, { done })} />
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
              <div class={clsx("min-w-0 flex-1", task.done && "opacity-50")}>
                <button
                  type="button"
                  class={clsx(
                    "block w-full cursor-text rounded-sm border-0 bg-transparent p-0 [text-align:inherit] [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-current",
                    task.done && "line-through",
                  )}
                  title="Edit"
                  onClick={() => setEditing(task.id)}
                >
                  {task.title}
                </button>
                <Details task={task} now={now} />
              </div>
            )}
            <DeleteButton
              name={task.title}
              onClick={() =>
                save((data) => ({
                  tasks: data.tasks.filter((t) => t.id !== task.id),
                }))
              }
            />
          </li>
        ))}
        {!shown.length && tasks.length > 0 && (
          <li class={SECONDARY}>No tasks here</li>
        )}
      </ScrollList>
    </div>
  );
}

interface CheckProps {
  task: Task;
  onChange: (done: boolean) => void;
}

const Check = ({ task, onChange }: CheckProps) => (
  <span class="relative mt-[0.1em] size-[1.15em] flex-none">
    <input
      type="checkbox"
      // The box is drawn smaller than the area that can be clicked.
      class="peer m-0 block size-full cursor-pointer appearance-none rounded-[0.3em] border border-solid border-current/40 bg-transparent after:absolute after:-inset-1 hover:border-current/80 not-checked:active:bg-current/25 checked:active:opacity-80 checked:border-(--card-accent) checked:bg-(--card-accent) focus-visible:outline-2 focus-visible:outline-current"
      aria-label={task.title}
      checked={task.done}
      onChange={(e) => onChange(e.currentTarget.checked)}
    />
    <span class="pointer-events-none absolute inset-0 grid place-items-center text-(--on-card-accent) opacity-0 peer-checked:opacity-100 [&>svg]:size-[0.9em] [&>svg]:stroke-3">
      <Icon name="check" />
    </span>
  </span>
);

interface DetailsProps {
  task: Task;
  /** Today, YYYY-MM-DD. */
  now: string;
}

/** Priority and date, under the title. */
function Details({ task, now }: DetailsProps) {
  const { priority, due, done } = task;
  if (!priority && !due) return null;
  const dueColor = due < now ? ALERT : due === now ? WARNING : SECONDARY;
  return (
    <div class="mt-[0.15em] flex flex-wrap items-center gap-[0.5em] text-[0.82em]">
      {priority > 0 && (
        <span
          class={clsx(
            "rounded-[0.4em] bg-current/15 px-[0.45em] font-semibold",
            PRIORITY_COLOR[priority as keyof typeof PRIORITY_COLOR],
          )}
          title={`Priority ${priority}`}
        >
          P{priority}
        </span>
      )}
      {due && (
        <span
          class={clsx(
            "flex items-center gap-[0.35em] whitespace-nowrap [&>svg]:size-[1em]",
            done ? SECONDARY : dueColor,
          )}
        >
          <Icon name="calendar" />
          {dueLabel(due, now)}
        </span>
      )}
    </div>
  );
}
