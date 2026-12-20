import type { CardData } from "./types";

/** Longest round or break, in minutes: the time left always has two digits for them. */
export const MAX_MINUTES = 99;
/** Most rounds of focus in a set. A short break follows each one, and a long break the last. */
export const MAX_ROUNDS = 9;

/** Where a timer is. Only holds moments, never a countdown, so the time stays right with the tab closed or the computer asleep. */
export interface Run {
  /** Place in the set, from 0: even numbers are rounds of focus, odd ones the breaks after them. */
  step: number;
  /** Length of the step in ms, as it was when started. 0: not started. */
  length: number;
  /** Length of the break that follows a round of focus by itself, in ms. */
  rest: number;
  /** Time left in ms, while paused. */
  left: number;
  /** When the step ends, in ms. 0: paused or not started. */
  end: number;
}

const waiting = (step: number): Run => ({
  step,
  length: 0,
  rest: 0,
  left: 0,
  end: 0,
});
export const FIRST_RUN = waiting(0);

export const isFocus = (step: number) => step % 2 === 0;
export const roundOf = (step: number) => Math.floor(step / 2) + 1;
const isLast = (step: number, rounds: number) => step === rounds * 2 - 1;
export const nameOf = (step: number, rounds: number) =>
  isFocus(step) ? "Focus" : isLast(step, rounds) ? "Long break" : "Break";

type Settings = Omit<CardData["focus"], "look">;

const lengthOf = (step: number, { work, rest, longRest, rounds }: Settings) =>
  60_000 * (isFocus(step) ? work : isLast(step, rounds) ? longRest : rest);

/** After the long break, a new set. */
const stepAfter = (step: number, rounds: number) => (step + 1) % (rounds * 2);

/** Where the timer is now. A break follows focus by itself; after it, the next round waits to be started, in case nobody is there. */
export function current(run: Run, settings: Settings, now: number): Run {
  if (!run.end || now < run.end) return run;
  const step = stepAfter(run.step, settings.rounds);
  if (!isFocus(run.step)) return waiting(step);
  const next = {
    ...waiting(step),
    length: run.rest,
    end: run.end + run.rest,
  };
  return current(next, settings, now);
}

/** Length of the step and time left in it, in ms. */
export function progressOf(run: Run, settings: Settings, now: number) {
  const length = run.length || lengthOf(run.step, settings);
  const left = run.end ? run.end - now : run.left || length;
  return { length, left };
}

/** Starts a step, or goes on with a paused one. */
export const start = (run: Run, settings: Settings, now: number): Run => {
  const { length, left } = progressOf(run, settings, now);
  return {
    step: run.step,
    length,
    rest: isFocus(run.step) ? lengthOf(run.step + 1, settings) : 0,
    left: 0,
    end: now + left,
  };
};

export const pause = (run: Run, now: number): Run => ({
  ...run,
  left: run.end - now,
  end: 0,
});

/** Goes to the next step, which runs if this one did. */
export const skip = (run: Run, settings: Settings, now: number): Run => {
  const next = waiting(stepAfter(run.step, settings.rounds));
  return run.end ? start(next, settings, now) : next;
};

const two = (n: number) => String(n).padStart(2, "0");

/** Minutes and seconds, rounded up so that it shows 00:00 only once it is over. */
export function leftText(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  return `${two(Math.floor(seconds / 60))}:${two(seconds % 60)}`;
}

export function timeText(at: number) {
  const date = new Date(at);
  return `${two(date.getHours())}:${two(date.getMinutes())}`;
}

/** Columns of the "minutes" look, which has a block for each minute: rows of 5, or of 10 when there are many. */
export const columnsOf = (minutes: number) =>
  minutes > 25 ? 10 : Math.min(minutes, 5);
