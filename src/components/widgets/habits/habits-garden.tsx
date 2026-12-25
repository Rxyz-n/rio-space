import { ScrollList } from "@/components/shared/list-parts";
import { clamp, clsx } from "@/utils";
import type { LookProps } from "./habits-parts";
import { daysText, HabitName, Streak } from "./habits-parts";
import type { PlantStage } from "./model";
import { plantStage, streak } from "./model";

/** Width of a pot's box in px, at least. */
const BOX = 84;

/** A plant for each habit, which grows with its days in a row. Pressing it marks today. */
export function HabitsGarden({
  habits,
  today,
  size,
  scale,
  actions,
}: LookProps) {
  const columns = clamp(
    Math.floor((size.w + 8) / (BOX * scale + 8)),
    1,
    habits.length,
  );
  return (
    <ScrollList
      class="grid min-h-0 flex-1 auto-rows-[minmax(5.6em,1fr)] gap-[var(--gy,0.5em)_var(--gx,0.5em)]"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {habits.map((habit) => {
        const done = habit.days.includes(today);
        const count = streak(habit, today);
        return (
          <li
            key={habit.id}
            class="group relative [container-type:size] rounded-[0.65em] bg-(--card-accent)/(--faint) has-[>div>button:first-child:hover]:bg-(--card-accent)/(--soft)"
          >
            <div class="flex size-full flex-col items-center gap-[0.3em] px-[0.4em] py-[0.5em]">
              <button
                type="button"
                // Covers the box, under the name.
                class="flex min-h-0 w-full flex-1 cursor-pointer justify-center rounded-[0.65em] border-0 bg-transparent p-0 text-inherit after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-current"
                title={`${done ? "Done today" : "Mark today as done"} · ${daysText(count)}`}
                aria-label={`${habit.title}, today`}
                aria-pressed={done}
                onClick={() => actions.onToggle(habit, today)}
              >
                <Plant stage={plantStage(count)} done={done} />
              </button>
              <div class="relative flex max-w-full flex-none items-center gap-[0.3em] text-[0.87em]">
                <HabitName habit={habit} actions={actions} />
              </div>
              <div class="pointer-events-none flex-none [@container(height<120px)]:hidden">
                <Streak habit={habit} today={today} />
              </div>
            </div>
          </li>
        );
      })}
    </ScrollList>
  );
}

/** A leaf on the stem: how high it is, its side and its length. */
type Leaf = [y: number, side: 1 | -1, length: number];
const LEAVES: Leaf[] = [
  [72, 1, 20],
  [66, -1, 20],
];
const PLANTS: Record<PlantStage, { top: number; leaves: Leaf[] }> = {
  seed: { top: 80, leaves: [] },
  sprout: {
    top: 62,
    leaves: [
      [64, 1, 16],
      [64, -1, 16],
    ],
  },
  leaves: { top: 46, leaves: LEAVES },
  bud: { top: 30, leaves: [...LEAVES, [56, 1, 18], [50, -1, 18]] },
  flower: { top: 18, leaves: [...LEAVES, [56, 1, 18], [50, -1, 18]] },
};
const leafPath = ([y, side, n]: Leaf) =>
  `M50 ${y}q${side * n * 0.3} ${-n * 0.75} ${side * n} ${-n * 0.6}q${-side * n * 0.2} ${n * 0.75} ${-side * n} ${n * 0.6}Z`;

interface PlantProps {
  stage: PlantStage;
  /** Paler until today is done, and then a tick on the pot. */
  done: boolean;
}

function Plant({ stage, done }: PlantProps) {
  const { top, leaves } = PLANTS[stage];
  return (
    <svg class="h-full max-w-full" viewBox="10 0 80 108" aria-hidden="true">
      <g class={clsx("fill-(--card-accent)", !done && "opacity-(--edge)")}>
        {stage === "seed" ? (
          <ellipse cx="50" cy="75" rx="6" ry="4.5" />
        ) : (
          <path
            d={`M50 80V${top}`}
            class="stroke-(--card-accent)"
            stroke-width="3.5"
            stroke-linecap="round"
          />
        )}
        {leaves.map((leaf) => (
          <path key={leaf.join()} d={leafPath(leaf)} />
        ))}
        {stage === "bud" && <path d="M50 34c-10-4-9-14 0-22 9 8 10 18 0 22Z" />}
        {stage === "flower" && (
          <>
            {[0, 72, 144, 216, 288].map((turn) => (
              <ellipse
                key={turn}
                cx="50"
                cy="10"
                rx="7"
                ry="9"
                transform={`rotate(${turn} 50 20)`}
              />
            ))}
            <circle cx="50" cy="20" r="5" class="fill-(--page-text)" />
          </>
        )}
      </g>
      <rect
        x="30"
        y="77"
        width="40"
        height="8"
        rx="2.5"
        class="fill-(--secondary)"
      />
      <path
        d="M34 85H66L63 104a3 3 0 0 1-3 3H40a3 3 0 0 1-3-3Z"
        class="fill-current/(--edge)"
      />
      {done && (
        <path
          d="M44 96l4 4 8-8"
          class="fill-none stroke-current"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      )}
    </svg>
  );
}
