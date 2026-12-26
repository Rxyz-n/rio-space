import type { ComponentChildren } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";

import { Dialog } from "./dialog";
import { NoneFound, SearchField } from "./search-field";

interface Group {
  title: string;
  /** Its choices, each with a key. Without any, the group isn't shown. */
  choices: ComponentChildren[];
}

interface Props {
  open: boolean;
  title: string;
  /** What is chosen, "icon" or "widget", for the texts. */
  noun: string;
  /** Class for the grid the choices of a group are in. */
  grid: string;
  /** The groups, with only the choices this text finds. */
  find: (query: string) => Group[];
  onClose: () => void;
  /** More ways to choose, below the list. */
  footer?: ComponentChildren;
}

/** A dialog to choose one of many things, in groups and found by typing. Every such dialog is this one, so they have the same size and scroll the same way. */
export function SearchDialog({
  open,
  title,
  noun,
  grid,
  find,
  onClose,
  footer,
}: Props) {
  const [query, setQuery] = useState("");
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (open) setQuery("");
  }, [open]);
  const found = find(query).filter((g) => g.choices.length > 0);
  return (
    <Dialog open={open} title={title} width="w-160" onClose={onClose}>
      {/* The window without the dialog's margin, padding and title: in a low one only the list gets shorter. */}
      <div class="flex max-h-[calc(100vh-100px)] flex-col">
        {/* Wrapped, or the column would make the field lower. */}
        <div class="grid flex-none">
          <SearchField noun={noun} value={query} onChange={setQuery} />
        </div>
        {/* As tall as all the choices, and stays so while typing, so the dialog doesn't jump. The scrollbar is in the dialog's padding, away from the choices. */}
        <div
          ref={list}
          class="-mr-4 -ml-1 mt-2 max-h-164 overflow-y-auto p-1 pr-2.5 [scrollbar-gutter:stable] slim-scrollbar"
          style={{
            height: query ? getComputedStyle(list.current!).height : "auto",
          }}
        >
          {found.map((g) => (
            <section key={g.title} class="not-first:mt-3">
              <h3 class="m-0 mb-1 px-1 text-[11px] font-semibold text-dim">
                {g.title}
              </h3>
              <div class={grid}>{g.choices}</div>
            </section>
          ))}
          {found.length === 0 && (
            <NoneFound noun={noun} onReset={() => setQuery("")} />
          )}
        </div>
        {footer && (
          <div class="-mx-4 grid flex-none gap-2 border-0 border-t border-solid border-line px-4 pt-3">
            {footer}
          </div>
        )}
      </div>
    </Dialog>
  );
}
