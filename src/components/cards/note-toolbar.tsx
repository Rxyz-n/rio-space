import type { ComponentChildren } from "preact";
import { useState } from "preact/hooks";

import { Button } from "@/components/ui/button";
import { FieldBox } from "@/components/ui/field-box";
import { Icon } from "@/components/ui/icon";
import { Popover, PopoverItem } from "@/components/ui/popover";
import { clsx, escapeHtml, isDark, safeUrl } from "@/utils";
import { PAGE_COLORS } from "./styles";

/** Formatting where the caret is. */
export interface Marks {
  heading: boolean;
  bold: boolean;
  italic: boolean;
  /** The command that turns the list off, "" outside one. Only pasted lists are numbered. */
  list: string;
  /** Some text is selected, not just a caret. */
  selected: boolean;
  link: HTMLAnchorElement | null;
  cell: HTMLTableCellElement | null;
}

/** `run` takes an editing command, its value, and the node to apply it to instead of the selection. */
type Run = (command: string, value?: string, target?: Element) => void;

const TOOL =
  "inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded border-0 bg-transparent p-0 opacity-75 hover:bg-current/10 hover:opacity-100 active:bg-current/25 aria-pressed:bg-current/20 aria-pressed:opacity-100 focus-visible:outline-2 focus-visible:outline-current [&_svg]:size-3.5";

/** Text colors, readable on the light or the dark cards they are offered for. */
const ON_LIGHT = {
  Red: "#9c1c10",
  Orange: "#7a3d00",
  Green: "#1d5a24",
  Blue: "#114a94",
  Purple: "#6a22a8",
};
const ON_DARK = {
  Red: "#ffb3a8",
  Orange: "#ffc58a",
  Green: "#a5e3a8",
  Blue: "#a9d0ff",
  Purple: "#dcbcff",
};

/** Sizes of the <font> tag, the ones editing commands use. */
const SIZES = { Small: "2", Normal: "3", Large: "5" };

const NEW_TABLE = `<table><tbody>${`<tr>${"<td><br></td>".repeat(3)}</tr>`.repeat(2)}</tbody></table><div><br></div>`;

interface Props {
  marks: Marks;
  /** The card's text color. */
  textColor: string;
  run: Run;
}

export function NoteToolbar({ marks, textColor, run }: Props) {
  const colors = isDark(textColor) ? ON_LIGHT : ON_DARK;
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset can't be laid out like this
    <div
      role="group"
      aria-label="Text formatting"
      class="mt-[calc(-1*var(--pt))] mr-[calc(-1*var(--pr))] mb-2 ml-[calc(-1*var(--pl))] flex flex-none items-center self-stretch border-0 border-b border-solid border-current/15 px-1.5 py-0.5 @max-[170px]:hidden [@container(max-height:80px)]:hidden [-webkit-text-stroke-width:0]"
      // Keeps the text selected while clicking the buttons.
      onMouseDown={(e) =>
        !(e.target as Element).closest("input") && e.preventDefault()
      }
    >
      <Tool
        label="Toggle heading"
        pressed={marks.heading}
        onClick={() => {
          // Never both: the browser puts the list inside the heading, which then can't be turned off.
          if (marks.list) run(marks.list);
          run("formatBlock", marks.heading ? "div" : "h2");
        }}
      >
        <Letter>H</Letter>
      </Tool>
      <Tool
        label="Toggle bold"
        pressed={marks.bold}
        onClick={() => run("bold")}
      >
        <Letter>B</Letter>
      </Tool>
      <Tool
        label="Toggle italic"
        pressed={marks.italic}
        onClick={() => run("italic")}
      >
        <Letter class="italic">I</Letter>
      </Tool>
      <Tool
        label="Toggle bullet list"
        pressed={!!marks.list}
        onClick={() => {
          if (marks.heading) run("formatBlock", "div");
          run(marks.list || "insertUnorderedList");
        }}
      >
        <Icon name="list" />
      </Tool>
      <LinkTool link={marks.link} selected={marks.selected} run={run} />
      {marks.cell ? (
        <TableTool cell={marks.cell} run={run} />
      ) : (
        <Tool
          label="Insert table"
          pressed={false}
          onClick={() => run("insertHTML", NEW_TABLE)}
        >
          <Icon name="table" />
        </Tool>
      )}
      <Popover
        label="Text color"
        trigger={<Icon name="palette" />}
        triggerClass={TOOL}
        class={clsx("p-1", PAGE_COLORS)}
      >
        {(close) =>
          Object.entries({ Default: textColor, ...colors }).map(
            ([name, color]) => (
              <PopoverItem
                key={name}
                onClick={() => {
                  close();
                  run("foreColor", color);
                }}
              >
                <span
                  class="size-3.5 rounded-full border border-solid border-ink/40"
                  style={{ background: color }}
                />
                {name}
              </PopoverItem>
            ),
          )
        }
      </Popover>
      <Popover
        label="Text size"
        trigger={<Letter>A</Letter>}
        triggerClass={TOOL}
        class={clsx("p-1", PAGE_COLORS)}
      >
        {(close) =>
          Object.entries(SIZES).map(([name, size]) => (
            <PopoverItem
              key={name}
              onClick={() => {
                close();
                run("fontSize", size);
              }}
            >
              {name}
            </PopoverItem>
          ))
        }
      </Popover>
    </div>
  );
}

interface ToolProps {
  label: string;
  pressed: boolean;
  onClick: () => void;
  children: ComponentChildren;
}

const Tool = ({ label, pressed, onClick, children }: ToolProps) => (
  <button
    type="button"
    class={TOOL}
    title={label}
    aria-label={label}
    aria-pressed={pressed}
    onClick={onClick}
  >
    {children}
  </button>
);

interface LetterProps {
  class?: string;
  children: string;
}

const Letter = ({ class: extra, children }: LetterProps) => (
  <span class={clsx("font-serif text-[14px]/none font-normal", extra)}>
    {children}
  </span>
);

interface LinkToolProps extends Pick<Marks, "link" | "selected"> {
  run: Run;
}

function LinkTool({ link, selected, run }: LinkToolProps) {
  const [text, setText] = useState("");
  const url = safeUrl(text);
  const invalid = !!text.trim() && !url;
  return (
    <Popover
      label={link ? "Edit link" : "Add link"}
      trigger={<Icon name="link" />}
      triggerClass={TOOL}
      pressed={!!link}
      class={clsx("w-64 p-2", PAGE_COLORS)}
      onOpen={() => setText(link?.href ?? "")}
    >
      {(close) => (
        <form
          class="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!url) return;
            close();
            if (link) run("createLink", url, link);
            else if (selected) run("createLink", url);
            else
              run(
                "insertHTML",
                `<a href="${escapeHtml(url)}">${escapeHtml(text.trim())}</a>&nbsp;`,
              );
          }}
        >
          <FieldBox>
            <input
              class="w-full min-w-0 border-0 bg-transparent px-2 py-0 outline-none selection:bg-accent selection:text-on-accent placeholder:text-dim"
              aria-label="Address"
              aria-invalid={invalid}
              placeholder="example.com"
              autofocus
              spellcheck={false}
              value={text}
              onInput={(e) => setText(e.currentTarget.value)}
            />
          </FieldBox>
          {invalid && <p class="m-0 text-dim">This address can't be used.</p>}
          <div class="flex gap-2">
            {link && (
              <>
                <Button
                  onClick={() => {
                    close();
                    run("unlink", undefined, link);
                  }}
                >
                  Remove
                </Button>
                <Button
                  title="Open link (Ctrl+click it in the note)"
                  onClick={() => open(link.href, "_blank", "noopener")}
                >
                  Open
                </Button>
              </>
            )}
            <Button submit variant="primary" class="ml-auto" disabled={!url}>
              {link ? "Save" : "Add"}
            </Button>
          </div>
        </form>
      )}
    </Popover>
  );
}

/** Each changes a copy of the table; `row` and `col` are where the caret is. */
const TABLE_EDITS: Record<
  string,
  (table: HTMLTableElement, row: number, col: number) => void
> = {
  "Add row below": (table, row) => {
    const { length } = table.rows[row].cells;
    const added = table.insertRow(row + 1);
    for (let i = 0; i < length; i++) added.insertCell().innerHTML = "<br>";
  },
  "Add column right": (table, _, col) => {
    for (const r of table.rows)
      r.insertCell(Math.min(col + 1, r.cells.length)).innerHTML = "<br>";
  },
  "Delete row": (table, row) => table.deleteRow(row),
  "Delete column": (table, _, col) => {
    for (const r of table.rows) if (col < r.cells.length) r.deleteCell(col);
  },
};

interface TableToolProps {
  /** Where the caret is. */
  cell: HTMLTableCellElement;
  run: Run;
}

function TableTool({ cell, run }: TableToolProps) {
  const table = cell.closest("table")!;
  const replace = (edit?: (typeof TABLE_EDITS)[string]) => {
    const copy = table.cloneNode(true) as HTMLTableElement;
    edit?.(copy, cell.closest("tr")!.rowIndex, cell.cellIndex);
    // Replaced as a whole through a command, so the browser's undo covers it.
    if (edit && copy.querySelector("td"))
      run("insertHTML", copy.outerHTML, table);
    else run("delete", undefined, table);
  };
  return (
    <Popover
      label="Edit table"
      trigger={<Icon name="table" />}
      triggerClass={TOOL}
      pressed
      class={clsx("p-1", PAGE_COLORS)}
    >
      {(close) =>
        [...Object.entries(TABLE_EDITS), ["Delete table"] as const].map(
          ([name, edit]) => (
            <PopoverItem
              key={name}
              onClick={() => {
                close();
                replace(edit);
              }}
            >
              {name}
            </PopoverItem>
          ),
        )
      }
    </Popover>
  );
}
