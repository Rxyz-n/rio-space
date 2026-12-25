import type { CardData, ProgressItem } from "@/model/types";

/** Largest number of episodes, chapters or levels. */
export const MAX_COUNT = 999999;

/** Reads a title as typed, with how far along it is at the end: "Frieren 8/28", or "One Piece 1135/?" when the total isn't known. A number alone, like in "Persona 5", stays in the title. */
export function parseItem(
  text: string,
): Pick<ProgressItem, "title" | "done" | "total"> {
  const found = /(?:^|\s)(\d{1,6}) ?\/ ?(\d{1,6}|\?)\s*$/.exec(text);
  const title = found ? text.slice(0, found.index) : text;
  const total = found && found[2] !== "?" ? Number(found[2]) : 0;
  const done = found ? Number(found[1]) : 0;
  return {
    title: title.trim().replace(/\s+/g, " "),
    done: total ? Math.min(done, total) : done,
    total,
  };
}

/** The item as the user would type it, to edit it. */
export const itemText = ({ title, done, total }: ProgressItem) =>
  `${title} ${done}/${total || "?"}`;

export const isFinished = ({
  done,
  total,
}: Pick<ProgressItem, "done" | "total">) => total > 0 && done >= total;

/** How far along after one more, never past the total. */
export const oneMore = ({ done, total }: ProgressItem) =>
  Math.min(done + 1, total || MAX_COUNT);

/** Finished items last; the rest stay in the order they were added. */
export const unfinishedFirst = (items: ProgressItem[]) =>
  [...items].sort((a, b) => Number(isFinished(a)) - Number(isFinished(b)));

/** The item "Up next" shows large: the chosen one, or the first that isn't finished. */
export const currentItem = ({
  items,
  current,
}: Pick<CardData["progress"], "items" | "current">): ProgressItem | undefined =>
  items.find((item) => item.id === current) ?? unfinishedFirst(items)[0];
