import type { ComponentChildren } from "preact";
import { useLayoutEffect, useState } from "preact/hooks";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FieldBox } from "@/components/ui/field-box";
import { INPUT } from "@/components/ui/field-input";
import { FileField } from "@/components/ui/file-field";
import { Icon } from "@/components/ui/icon";
import { useAddImages } from "@/hooks/use-add-images";
import { clsx, nameHas } from "@/utils";

export interface Choice {
  id: string;
  name: string;
  picture: ComponentChildren;
  /** Whether it is the one in use. */
  pressed: boolean;
  /** Not called for the one in use, so what was changed since it was picked stays. */
  onPick: () => void;
}

export interface Group {
  title: string;
  choices: Choice[];
  /** Whether typing its title finds all of it. */
  byTitle?: boolean;
}

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  /** What is chosen, "icon" or "sticker", for the texts. */
  noun: string;
  groups: Group[];
  /** Receives the id of an image added from the computer. */
  onImage: (image: string) => void;
  /** Limits of that image, see addImage. */
  maxSide?: number;
  maxBytes?: number;
  /** Which images can be added, shown while there is nothing else to say. */
  note?: string;
  /** More ways to choose, above the upload button. */
  children?: ComponentChildren;
}

/** A dialog to choose a picture: those of the app in groups, found by their names, or an image from the computer. */
export function PickDialog({
  open,
  onClose,
  title,
  noun,
  groups,
  onImage,
  maxSide,
  maxBytes,
  note,
  children,
}: Props) {
  const [query, setQuery] = useState("");
  const { status, busy, add, clear } = useAddImages(maxSide, maxBytes);
  useLayoutEffect(() => {
    if (open) setQuery("");
  }, [open]);
  const close = () => {
    clear();
    onClose();
  };
  const found = groups
    .map((g) => ({ ...g, choices: find(g, query) }))
    .filter((g) => g.choices.length > 0);
  const message = status || note;
  return (
    <Dialog open={open} title={title} width="w-140" onClose={close}>
      <FieldBox class="gap-2 px-2">
        <span class="flex-none text-dim">
          <Icon name="search" />
        </span>
        <input
          class={INPUT}
          aria-label={`Search ${noun}s`}
          placeholder={`Search ${noun}s`}
          value={query}
          spellcheck={false}
          onInput={(e) => setQuery(e.currentTarget.value)}
        />
      </FieldBox>
      {/* The same height for any number of choices, so the dialog doesn't jump while typing. It leaves room for the rest, so only the choices scroll. */}
      <div class="-mx-1 mt-2 h-150 max-h-[calc(100vh-240px)] overflow-y-auto p-1 slim-scrollbar">
        {found.map((g) => (
          <section key={g.title} class="not-first:mt-3">
            <h3 class="m-0 mb-1 px-1 text-[11px] font-semibold text-dim">
              {g.title}
            </h3>
            <div class="grid grid-cols-6 gap-1">
              {g.choices.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  class="grid min-w-0 cursor-pointer justify-items-center gap-1.5 rounded-lg border-0 bg-transparent px-1 py-2.5 transition-colors hover:bg-field active:bg-line aria-pressed:bg-field aria-pressed:text-accent motion-reduce:transition-none focus-ring"
                  aria-pressed={c.pressed}
                  // A long name is cut short below.
                  title={c.name}
                  onClick={() => {
                    close();
                    if (!c.pressed) c.onPick();
                  }}
                >
                  {c.picture}
                  <span class="max-w-full truncate text-[11px]">{c.name}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
        {found.length === 0 && (
          <div class="grid h-full place-content-center justify-items-center gap-2 text-center text-dim">
            <Icon name="search" />
            <p class="m-0" role="status">
              No {noun} with that name
            </p>
            <Button onClick={() => setQuery("")}>Show all {noun}s</Button>
          </div>
        )}
      </div>
      <div class="-mx-4 grid gap-2 border-0 border-t border-solid border-line px-4 pt-3">
        {children}
        <div class="flex">
          <FileField
            accept="image/*"
            disabled={busy}
            onPick={async (files) => {
              const [image] = await add(files);
              if (!image) return;
              close();
              onImage(image);
            }}
          >
            <Icon name="image" />
            Upload image
          </FileField>
        </div>
        {message && (
          <p class="m-0 text-dim" role="status">
            {message}
          </p>
        )}
      </div>
    </Dialog>
  );
}

/** A picture on a square light enough for dark lines to show, but not glaring. `large`: for a frame, whose details are small; a little darker, as some have light lines. */
export const Picture = ({ url, large }: { url: string; large?: boolean }) => (
  <span
    class={clsx(
      "grid place-items-center rounded-md",
      large
        ? "size-16 bg-dim"
        : "size-12 bg-[color-mix(in_srgb,var(--color-ink),var(--color-dim))]",
    )}
  >
    <img
      class={clsx("object-contain", large ? "size-15" : "size-10")}
      src={url || undefined}
      alt=""
      draggable={false}
    />
  </span>
);

/** The choices of a group whose name has this text in it, or all of them when it is the start of the group's title: from three letters, or "s" would find every sticker. */
function find({ title, choices, byTitle }: Group, text: string) {
  const start = text.trim().toLowerCase();
  if (byTitle && start.length > 2 && title.toLowerCase().startsWith(start))
    return choices;
  return choices.filter((c) => nameHas(c.name, text));
}
