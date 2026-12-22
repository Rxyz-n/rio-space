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
  ticketTone,
  toDate,
  toDay,
} from "@/model/todo";
import type { CardData, CardOf, Task, TodoFilter } from "@/model/types";
import { write } from "@/store";
import { clsx, newId } from "@/utils";
import { AddBox, DeleteButton, ItemEditor, ScrollList } from "./list-parts";
import { ALERT, ONE_LINE, SECONDARY, TRIMMED, WARNING } from "./styles";

const PRIORITY_COLOR = { 1: ALERT, 2: WARNING, 3: "card-accent" };
const TONE = {
  alert: "var(--alert)",
  warning: "var(--warning)",
  accent: "var(--card-accent)",
  "": "",
};
/** On the stub, above the day. */
const MONTH = new Intl.DateTimeFormat("en-US", { month: "short" });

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

  const ticket = (task: Task) => {
    const { title, priority, due, done } = task;
    const tone = TONE[ticketTone(task, now)];
    return (
      <li
        key={task.id}
        class={clsx(
          // The two notches beside the stub are holes: the card shows through.
          "group flex h-[3.1em] flex-none rounded-[0.55em] [--notch:0.4em] [--stub:3.1em] [mask:radial-gradient(circle_at_var(--stub)_0,#0000_var(--notch),#000_calc(var(--notch)+0.5px))_top/100%_51%_no-repeat,radial-gradient(circle_at_var(--stub)_100%,#0000_var(--notch),#000_calc(var(--notch)+0.5px))_bottom/100%_51%_no-repeat]",
          tone ? "bg-(--tone)/7" : "bg-current/8",
          done && "opacity-50",
        )}
        style={tone ? { "--tone": tone } : undefined}
      >
        <span
          class={clsx(
            "grid w-(--stub) flex-none place-content-center justify-items-center border-0 border-r-[1.5px] border-dashed border-current/45 leading-none",
            tone ? "bg-(--tone)/22 text-(--tone)" : SECONDARY,
          )}
        >
          <small
            class={clsx(
              "text-[0.55em] font-bold tracking-[0.08em] opacity-75",
              TRIMMED,
            )}
          >
            {due ? MONTH.format(toDate(due)).toUpperCase() : "NO"}
          </small>
          <b
            class={clsx(
              "mt-[0.12em] tabular-nums",
              due ? "text-[1.05em]" : "text-[0.9em]",
              TRIMMED,
            )}
          >
            {due ? toDate(due).getDate() : "—"}
          </b>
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
              {priority > 0 && !done && (
                <span
                  class={clsx(
                    "block text-[0.55em] font-bold tracking-[0.08em] uppercase",
                    ONE_LINE,
                    PRIORITY_COLOR[priority as keyof typeof PRIORITY_COLOR],
                  )}
                >
                  Priority {priority}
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
      <ScrollList class="flex min-h-0 flex-col [--in:4px] empty:hidden gap-[var(--gy,0.45em)]">
        {shown.map(ticket)}
        {!shown.length && tasks.length > 0 && (
          <li class={clsx(SECONDARY, TRIMMED)}>No tasks here</li>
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
  <span class="relative size-[1.15em] flex-none">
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
