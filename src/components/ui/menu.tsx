import type { ComponentChildren, TargetedKeyboardEvent } from "preact";
import { useId, useRef } from "preact/hooks";

import { clsx } from "@/utils";
import { Button } from "./button";
import { Icon } from "./icon";
import { Separator } from "./separator";
import { SURFACE } from "./surface";

/** Space between the button and the menu. */
const GAP = 12;

interface MenuGroup {
  title?: string;
  items: {
    key: string;
    text: string;
    /** For a choice: whether it is the current one. */
    checked?: boolean;
    /** Shown in red, for an action that deletes something. */
    danger?: boolean;
    onPick: () => void;
  }[];
}

interface Props {
  /** Full name, for screen readers. */
  label: string;
  groups: MenuGroup[];
  /** What the button shows. */
  children: ComponentChildren;
}

/** A button that opens a list of actions above it. The browser closes the list on Esc or a click outside. */
export function Menu({ label, groups, children }: Props) {
  const id = useId();
  const anchor = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const items = () => [
    ...menu.current!.querySelectorAll<HTMLElement>("[role^=menuitem]"),
  ];

  const onKeyDown = (e: TargetedKeyboardEvent<HTMLElement>) => {
    // Keys pressed in an open menu must not reach the card shortcuts: Esc would deselect, arrows would move the card.
    e.stopPropagation();
    if (e.key === "Tab") return menu.current!.hidePopover();
    const all = items();
    const at = all.indexOf(document.activeElement as HTMLElement);
    const to = {
      ArrowDown: at + 1,
      ArrowUp: at < 0 ? -1 : at - 1,
      Home: 0,
      End: -1,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    all.at(to % all.length)!.focus();
  };

  return (
    <div ref={anchor} class="flex">
      <Button label={label} menu={id}>
        {children}
      </Button>
      <div
        ref={menu}
        id={id}
        popover="auto"
        role="menu"
        aria-label={label}
        tabIndex={-1}
        class={clsx(
          SURFACE,
          "pop inset-auto m-0 max-h-[60vh] min-w-36 origin-bottom-left overflow-y-auto p-1 shadow-xl shadow-shade/40 outline-none slim-scrollbar",
        )}
        onKeyDown={onKeyDown}
        onBeforeToggle={(e) => {
          const box = anchor.current!.getBoundingClientRect();
          e.currentTarget.style.left = `${box.left}px`;
          e.currentTarget.style.bottom = `${innerHeight - box.top + GAP}px`;
        }}
        onToggle={(e) => e.newState === "open" && items()[0].focus()}
      >
        {groups.map(({ title, items }, i) => (
          // biome-ignore lint/a11y/useSemanticElements: a fieldset isn't allowed inside a menu
          <div key={title} role="group" aria-label={title}>
            {i > 0 && (
              <div class="-mx-1 my-1">
                <Separator />
              </div>
            )}
            {title && (
              <div class="flex h-7 items-center px-2 text-[11px] font-semibold text-dim">
                {title}
              </div>
            )}
            {items.map(({ key, text, checked, danger, onPick }) => (
              // biome-ignore lint/a11y/useAriaPropsSupportedByRole: only set together with the role that supports it
              <button
                key={key}
                type="button"
                role={checked === undefined ? "menuitem" : "menuitemradio"}
                aria-checked={checked}
                tabIndex={-1}
                class={clsx(
                  "flex h-7 w-full cursor-pointer items-center justify-between gap-3 rounded-md border-0 bg-transparent px-2 outline-none hover:bg-field focus-visible:bg-field active:bg-line",
                  danger && "text-danger",
                )}
                onClick={() => {
                  menu.current!.hidePopover();
                  onPick();
                }}
              >
                {text}
                {checked && <Icon name="check" />}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
