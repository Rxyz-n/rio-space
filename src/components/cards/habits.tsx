import { useState } from "preact/hooks";

import { Icon } from "@/components/ui/icon";
import { useNow } from "@/hooks/use-now";
import { useSize } from "@/hooks/use-size";
import { currentHabit, toggleDay } from "@/model/habits";
import { toDay } from "@/model/todo";
import type { CardData, CardOf, Habit } from "@/model/types";
import { writeData } from "@/store/actions";
import { clsx, newId } from "@/utils";
import { HabitsChain } from "./habits-chain";
import { HabitsGarden } from "./habits-garden";
import { HabitsGrid } from "./habits-grid";
import type { HabitActions } from "./habits-parts";
import { AddBox, ItemEditor, TitleRow } from "./list-parts";
import { Message } from "./message";
import { TRIMMED } from "./styles";

const LOOKS = { chain: HabitsChain, garden: HabitsGarden, grid: HabitsGrid };

interface Props {
  card: CardOf<"habits">;
}

export function Habits({ card }: Props) {
  const { look, habits, showTitle } = card.data;
  const today = toDay(useNow(false));
  const { ref, size } = useSize();
  const [editing, setEditing] = useState("");
  const [adding, setAdding] = useState(false);

  const save = (
    change: (data: CardData["habits"]) => Partial<CardData["habits"]>,
  ) => writeData("habits", card.id, change);
  const update = (id: string, change: (habit: Habit) => Partial<Habit>) =>
    save((data) => ({
      habits: data.habits.map((h) =>
        h.id === id ? { ...h, ...change(h) } : h,
      ),
    }));
  const onAdd = (text: string) => {
    const title = text.trim();
    if (!title) return false;
    const id = newId();
    save((data) => ({
      habits: [...data.habits, { id, title, days: [] }],
      // The grid shows the new one.
      current: id,
    }));
    return true;
  };
  const actions: HabitActions = {
    editing,
    onEdit: setEditing,
    onEdited: ({ id }, text) => {
      setEditing("");
      const title = text.trim();
      if (title) update(id, () => ({ title }));
    },
    onToggle: ({ id }, day) =>
      update(id, (h) => ({ days: toggleDay(h.days, day) })),
    onDelete: ({ id }) =>
      save((data) => ({ habits: data.habits.filter((h) => h.id !== id) })),
    onPick: ({ id }) => save(() => ({ current: id })),
  };

  const Look = LOOKS[look];
  const current = currentHabit(card.data);
  return (
    <div
      ref={ref}
      class="flex size-full flex-col [justify-content:safe_var(--ay)] gap-[var(--gy,0.7em)] text-[length:calc(15px*var(--ts))] leading-[calc(1.35*var(--lh))]"
    >
      {showTitle && (
        // Short cards leave the room to the habits.
        <TitleRow icon="sprout" class="[@container(height<150px)]:hidden">
          {adding ? (
            <ItemEditor
              label="Add a habit"
              text=""
              onDone={(text) => {
                setAdding(false);
                onAdd(text);
              }}
            />
          ) : (
            <span class={clsx("flex-1", TRIMMED)}>Habits</span>
          )}
          {current && (
            <button
              type="button"
              // Taller than the row, which stays as tall as its text.
              class="-my-1 grid size-[max(24px,1.85em)] flex-none cursor-pointer place-items-center rounded-[0.5em] border-0 bg-(--card-accent)/(--soft) p-0 text-(--card-accent) hover:bg-(--card-accent)/(--hover) active:bg-(--card-accent)/(--press) focus-visible:outline-2 focus-visible:outline-current [&>svg]:size-[1.15em]"
              title="Add a habit"
              aria-label="Add a habit"
              onClick={() => setAdding(true)}
            >
              <Icon name="plus" />
            </button>
          )}
        </TitleRow>
      )}
      {(!showTitle || !current) && (
        <div
          class={clsx(
            "flex flex-none text-[0.93em]",
            current && "[@container(height<150px)]:hidden",
          )}
        >
          <AddBox
            label="Add a habit"
            hint="Something to do every day"
            placeholder="Add a habit"
            onAdd={onAdd}
          />
        </div>
      )}
      {current ? (
        size && (
          <Look
            habits={habits}
            current={current}
            today={today}
            size={size}
            scale={card.style.text.size / 100}
            actions={actions}
          />
        )
      ) : (
        <div class="grid min-h-0 flex-1 place-items-center overflow-hidden text-center [--ax:center]">
          <Message
            icon="sprout"
            title="No habits yet"
            text="Try “Read 20 pages”"
          />
        </div>
      )}
    </div>
  );
}
