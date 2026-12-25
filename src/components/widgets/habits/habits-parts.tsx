import {
  DeleteButton,
  ItemEditor,
  NO_ROOM,
  TITLE_BUTTON,
} from "@/components/shared/list-parts";
import { ONE_LINE, SECONDARY, TRIMMED } from "@/components/shared/styles";
import { Icon } from "@/components/ui/icon";
import type { Habit } from "@/model/types";
import { clsx } from "@/utils";
import { toDate } from "@/utils/date";
import { streak } from "./model";

// Shared by the looks of the Habits widget.

/** What can be done to a habit. */
export interface HabitActions {
  /** Id of the habit whose title is being edited. */
  editing: string;
  onEdit: (id: string) => void;
  onEdited: (habit: Habit, text: string) => void;
  onToggle: (habit: Habit, day: string) => void;
  onDelete: (habit: Habit) => void;
  onPick: (habit: Habit) => void;
}

export interface LookProps {
  /** At least one. */
  habits: Habit[];
  /** The one the grid shows. */
  current: Habit;
  today: string;
  /** Room inside the card's padding, in px. */
  size: { w: number; h: number };
  /** Of the card's text: 1 is 15px. */
  scale: number;
  actions: HabitActions;
}

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
});
export const dayName = (day: string) => dayFormat.format(toDate(day));

export const daysText = (count: number) =>
  `${count} ${count === 1 ? "day" : "days"} in a row`;

/** Moves the focus from a day to another with the arrow keys: `steps` tells how many days each one goes. */
export function moveFocus(e: KeyboardEvent, steps: Record<string, number>) {
  const step = steps[e.key];
  if (!step) return;
  e.preventDefault();
  const days = [...(e.currentTarget as HTMLElement).querySelectorAll("button")];
  days[days.indexOf(e.target as HTMLButtonElement) + step]?.focus();
}

interface HabitProps {
  habit: Habit;
  actions: HabitActions;
}

/** Its parent needs the class "group", which shows the button to delete it. */
export const HabitName = ({ habit, actions }: HabitProps) =>
  actions.editing === habit.id ? (
    <ItemEditor
      label="Edit habit"
      text={habit.title}
      onDone={(text) => actions.onEdited(habit, text)}
    />
  ) : (
    <>
      <button
        type="button"
        class={clsx(
          TITLE_BUTTON,
          "min-w-0 flex-1 cursor-text",
          ONE_LINE,
          TRIMMED,
        )}
        title={habit.title}
        onClick={() => actions.onEdit(habit.id)}
      >
        {habit.title}
      </button>
      <DeleteButton
        name={habit.title}
        class={NO_ROOM}
        onClick={() => actions.onDelete(habit)}
      />
    </>
  );

interface StreakProps {
  habit: Habit;
  today: string;
}

/** Days in a row, in the accent color once today is done. */
export function Streak({ habit, today }: StreakProps) {
  const count = streak(habit, today);
  return (
    <span
      class={clsx(
        "flex flex-none items-center gap-[0.2em] text-[0.87em] font-semibold tabular-nums [&>svg]:size-[1em]",
        habit.days.includes(today) ? "card-accent" : SECONDARY,
      )}
      title={daysText(count)}
    >
      <Icon name="flame" />
      <span class={TRIMMED}>{count}</span>
    </span>
  );
}
