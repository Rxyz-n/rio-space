import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";

import { useDoc } from "@/hooks/use-doc";
import type { CardOf } from "@/model/types";
import { writeData } from "@/store/actions";
import { clsx } from "@/utils";
import { splitAlpha } from "@/utils/color";
import { cleanHtml, toColors, toNames } from "@/utils/rich-text";
import type { Marks } from "./note-toolbar";
import { NoteToolbar } from "./note-toolbar";
import { TRIM } from "./styles";

const NO_MARKS: Marks = {
  heading: false,
  bold: false,
  italic: false,
  list: "",
  selected: false,
  link: null,
  cell: null,
};

interface Props {
  card: CardOf<"note">;
}

export function Note({ card }: Props) {
  const { html } = card.data;
  const { color, trim } = card.style.text;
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
      if (!box.parentElement!.contains(document.activeElement))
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

  const onInput = () => {
    const next = cleanHtml(editor.current!.innerHTML, toNames(colors, color));
    shown.current = { html: next, inks };
    writeData("note", card.id, () => ({ html: next }));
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
    document.execCommand(command, false, value);
    readMarks();
  };

  return (
    <>
      <NoteToolbar marks={marks} textColor={color} colors={colors} run={run} />
      {/* biome-ignore lint/a11y/useSemanticElements: a textarea can't hold formatted text */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: with the keyboard, links open from the toolbar */}
      <div
        ref={editor}
        class={clsx(
          "rich-text min-h-0 flex-1 [align-content:safe_var(--ay)] cursor-text self-stretch overflow-y-auto text-[length:calc(15px*var(--ts))] leading-[calc(1.45*var(--lh))] outline-none select-text [overflow-wrap:anywhere] [scrollbar-width:thin]",
          // The padding keeps the accents of the first line and the tails of the last from being cut off. Below, it holds the whole rest of the line, or a note placed at the bottom would scroll.
          trim &&
            clsx(
              TRIM,
              "-mt-[0.4em] mb-[calc(-1*var(--rest))] pt-[0.4em] pb-(--rest) [--rest:max(0.5em,0.75em*var(--lh)-0.25em)]",
            ),
          !html &&
            "before:pointer-events-none before:absolute before:inset-x-0 before:italic before:content-[attr(aria-placeholder)]",
          !html && trim && "before:[text-box:inherit]",
        )}
        contentEditable
        role="textbox"
        tabIndex={0}
        aria-multiline="true"
        aria-label="Note"
        aria-placeholder="Write something…"
        spellcheck={false}
        onInput={onInput}
        onFocus={restoreCaret}
        onClick={(e) => {
          const link = (e.target as Element).closest("a");
          if (link && (e.ctrlKey || e.metaKey))
            open(link.href, "_blank", "noopener");
        }}
        onPaste={(e) => {
          const data = e.clipboardData!;
          const pasted = data.getData("text/html");
          // The browser handles plain text well by itself. Anything else, like an image, can't be in a note.
          if (!pasted && data.getData("text/plain")) return;
          e.preventDefault();
          if (pasted)
            document.execCommand("insertHTML", false, cleanHtml(pasted));
        }}
      />
    </>
  );
}
