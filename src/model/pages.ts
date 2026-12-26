import { list, obj } from "@/utils";
import { MAX_NAME } from "./constants";
import { isId } from "./doc";
import type { Page } from "./types";

/** The page that exists from the start. */
export const FIRST_PAGE: Page = { id: "first", name: "Page 1" };

export const cleanName = (name: string) => name.trim().slice(0, MAX_NAME);

/** `base` with `suffix`, and a number after it if another page, or component, has that name. A long base is cut to leave them room. */
export function freeName(
  base: string,
  others: { name: string }[],
  suffix = "",
): string {
  const withEnd = (end: string) =>
    base.slice(0, MAX_NAME - end.length).trimEnd() + end;
  let name = withEnd(suffix);
  for (let n = 2; others.some((o) => o.name === name); n++)
    name = withEnd(`${suffix} ${n}`);
  return name;
}

/** Reads the saved list of pages. Returns null if it isn't one, or is empty. */
export function parsePages(raw: unknown): Page[] | null {
  const pages = new Map<string, Page>();
  for (const item of list(obj(raw).list)) {
    const { id, name } = obj(item);
    if (!isId(id) || pages.has(id)) continue;
    pages.set(id, {
      id,
      name: (typeof name === "string" && cleanName(name)) || "Page",
    });
  }
  return pages.size ? [...pages.values()] : null;
}
