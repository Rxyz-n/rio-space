import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";

import { SECONDARY, TRIM_END } from "@/components/shared/styles";
import { Icon } from "@/components/ui/icon";
import { useDoc } from "@/hooks/use-doc";
import type { CardOf } from "@/model/types";
import { writeData } from "@/store/actions";
import { clsx } from "@/utils";
import { splitAlpha } from "@/utils/color";
import type { Marks } from "./note-toolbar";
import { NoteToolbar } from "./note-toolbar";
import { cleanHtml, toColors, toNames } from "./rich-text";

const NO_MARKS: Marks = {
  heading: false,
  bold: false,
  italic: false,
  list: "",
  selected: false,
  link: null,
  cell: null,
};

/** Reaches the card's edges, so that the lines do too; the text stays inside the padding. --bottom: see Note. */
const PAGE =
  "ruled absolute inset-0 pt-2 pr-(--pr) pb-(--bottom) pl-(--pl) [align-content:safe_var(--ay)] text-[length:calc(15px*var(--ts))] leading-(--line)";

interface Props {
  card: CardOf<"note">;
}

export function Note({ card }: Props) {
  const { html } = card.data;
  const { color, trim, valign } = card.style.text;
  const { palette } = useDoc().doc;
  // The editing commands only know colors without opacity.
  const colors = {
    accent: splitAlpha(card.style.text.accent).hex,
    alert: splitAlpha(palette.alert).hex,
    warning: splitAlpha(palette.warning).hex,
    positive: splitAlpha(palette.positive).hex,
  };
  /** Any other color changes what the editor has to show. */
  const inks = [color, ...Object.values(colors)].join();
  const editor = useRef<HTMLDivElement>(null);
  /** What the editor shows. While typing it is already up to date, and filling it again would lose the caret. */
  const shown = useRef({ html: "", inks });
  /** Last selection inside the editor, to return to after using the toolbar. */
  const range = useRef<Range | null>(null);
  const [marks, setMarks] = useState(NO_MARKS);

  useLayoutEffect(() => {
    if (shown.current.html === html && shown.current.inks === inks) return;
    shown.current = { html, inks };
    editor.current!.innerHTML = cleanHtml(html, toColors(colors));
  }, [html, inks]);

  const readMarks = () => {
    const box = editor.current;
    // Already removed from the page: effects are only cleaned up a moment later.
    if (!box) return;
    const selection = getSelection()!;
    if (!selection.rangeCount || !box.contains(selection.anchorNode)) {
      // Keep the marks while a field of the toolbar has the focus.
      if (!box.closest(".slot")!.contains(document.activeElement))
        setMarks(NO_MARKS);
      return;
    }
    range.current = selection.getRangeAt(0).cloneRange();
    const node = selection.anchorNode!;
    const at = node instanceof Element ? node : node.parentElement!;
    setMarks({
      heading: !!at.closest("h2"),
      // Headings are bold until it is turned off.
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
      list:
        ["insertUnorderedList", "insertOrderedList"].find((command) =>
          document.queryCommandState(command),
        ) ?? "",
      selected: !selection.isCollapsed,
      link: at.closest("a"),
      cell: at.closest("td"),
    });
  };

  useEffect(() => {
    document.addEventListener("selectionchange", readMarks);
    return () => document.removeEventListener("selectionchange", readMarks);
  }, []);

  const onInput = (e: InputEvent) => {
    const next = cleanHtml(editor.current!.innerHTML, toNames(colors, color));
    shown.current = { html: next, inks };
    writeData("note", card.id, () => ({ html: next }));
    // The browser leaves an empty heading behind, though the note is blank again.
    if (
      !next &&
      e.inputType.startsWith("delete") &&
      editor.current!.querySelector("h2")
    )
      run("formatBlock", "div");
  };

  /** Tab goes to the next cell of a table, Shift+Tab to the one before. Past the last or the first it leaves the note, as elsewhere. */
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Tab" || !marks.cell) return;
    const cells = [...marks.cell.closest("table")!.querySelectorAll("td")];
    const cell = cells[cells.indexOf(marks.cell) + (e.shiftKey ? -1 : 1)];
    if (!cell) return;
    e.preventDefault();
    const end = document.createRange();
    end.selectNodeContents(cell);
    end.collapse(false);
    select(end);
  };

  const select = (to: Range) => {
    const selection = getSelection()!;
    selection.removeAllRanges();
    selection.addRange(to);
  };

  /** On focus the browser puts the caret at the start; this returns it to where it was, or to the end the first time. A click then moves it as usual. */
  const restoreCaret = () => {
    const end = document.createRange();
    end.selectNodeContents(editor.current!);
    end.collapse(false);
    select(range.current ?? end);
  };

  /** Runs an editing command on the selection, or on `target`. These commands are marked as deprecated, but nothing replaces them and they work with the browser's own undo. */
  const run = (command: string, value?: string, target?: Element) => {
    if (document.activeElement !== editor.current) editor.current!.focus();
    if (target) {
      const whole = document.createRange();
      whole.selectNode(target);
      select(whole);
    }
    document.execCommand("defaultParagraphSeparator", false, "div");
    document.execCommand("styleWithCSS", false, "false");
    const selection = getSelection()!;
    // Chromium moves a lone caret to the start of a line it turns into a list, but keeps a selection: the line up to the caret is selected meanwhile.
    const caret = command.endsWith("List") && selection.isCollapsed;
    if (caret) selection.modify("extend", "backward", "paragraphboundary");
    document.execCommand(command, false, value);
    if (caret) selection.collapseToEnd();
    readMarks();
  };

  return (
    <>
      <NoteToolbar marks={marks} textColor={color} colors={colors} run={run} />
      <div
        class={clsx(
          "relative mr-[calc(-1*var(--pr))] mb-[calc(-1*var(--bottom))] ml-[calc(-1*var(--pl))] min-h-0 flex-1 self-stretch",
          // Holds the whole rest of the last line, or a note placed at the bottom would scroll.
          trim
            ? "[--bottom:max(var(--pb),13px*var(--ts)*var(--lh))]"
            : "[--bottom:var(--pb)]",
        )}
      >
        {/* biome-ignore lint/a11y/useSemanticElements: a textarea can't hold formatted text */}
        <div
          ref={editor}
          class={clsx(
            PAGE,
            "rich-text peer cursor-text overflow-x-hidden overflow-y-auto outline-none select-text [overflow-wrap:anywhere] [scrollbar-width:thin]",
            valign === "start" && "from-top",
            // The first line keeps its room, to stay on the lines of the page.
            trim && TRIM_END,
            // Until it is clicked, Empty is shown instead.
            !html && "blank not-focus:opacity-0",
          )}
          contentEditable
          role="textbox"
          tabIndex={0}
          aria-multiline="true"
          aria-label="Note"
          aria-placeholder="Write something…"
          spellcheck={false}
          onInput={onInput}
          onKeyDown={onKeyDown}
          onFocus={restoreCaret}
          onClick={(e) => {
            const link = (e.target as Element).closest("a");
            if (link && (e.ctrlKey || e.metaKey))
              open(link.href, "_blank", "noopener");
          }}
          onBeforeInput={(e) => {
            const data = e.dataTransfer;
            if (!data || !/^insertFrom(Paste|Drop)$/.test(e.inputType)) return;
            const added = data.getData("text/html");
            // The browser handles plain text well by itself. Anything else, like an image, can't be in a note.
            if (!added && data.getData("text/plain")) return;
            e.preventDefault();
            const clean = cleanHtml(added);
            // Inserting nothing would delete the selected text.
            if (!clean) return;
            // A drop goes where the pointer is, not where the caret was.
            const [at] = e.getTargetRanges();
            const place = document.createRange();
            place.setStart(at.startContainer, at.startOffset);
            place.setEnd(at.endContainer, at.endOffset);
            select(place);
            document.execCommand("insertHTML", false, clean);
          }}
        />
        {!html && <Empty fromTop={valign === "start"} />}
      </div>
    </>
  );
}

interface EmptyProps {
  fromTop: boolean;
}

/** Over the editor, which takes the clicks. Each part is as tall as whole lines, to stand on them. */
const Empty = ({ fromTop }: EmptyProps) => (
  <div
    class={clsx(
      PAGE,
      "pointer-events-none grid overflow-clip [justify-items:var(--ax)] peer-focus:hidden",
      fromTop && "from-top",
    )}
    aria-hidden="true"
  >
    <span class="flex h-[calc(2*var(--line))] items-center text-(--card-accent) [@container(height<130px)]:hidden">
      <span class="grid size-[min(2.9em,1.8*var(--line))] place-items-center rounded-[0.8em] bg-(--card-accent)/(--soft) [&>svg]:size-[1.5em]">
        <Icon name="note" />
      </span>
    </span>
    <span class="text-[1.1em] leading-(--line) font-semibold">
      Write something
    </span>
    <span
      class={clsx(
        "text-[0.9em] leading-(--line) @max-[150px]:hidden [@container(height<80px)]:hidden",
        SECONDARY,
      )}
    >
      Click anywhere to start
    </span>
  </div>
);
