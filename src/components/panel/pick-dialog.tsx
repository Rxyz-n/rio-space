import type { ComponentChildren } from "preact";

import { FileField } from "@/components/ui/file-field";
import { Icon } from "@/components/ui/icon";
import { SearchDialog } from "@/components/ui/search-dialog";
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
  const { status, busy, add, clear } = useAddImages(maxSide, maxBytes);
  const close = () => {
    clear();
    onClose();
  };
  const message = status || note;
  const toChoice = (c: Choice) => (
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
  );
  return (
    <SearchDialog
      open={open}
      title={title}
      noun={noun}
      grid="grid grid-cols-6 gap-1"
      find={(query) =>
        groups.map((g) => ({
          title: g.title,
          choices: find(g, query).map(toChoice),
        }))
      }
      onClose={close}
      footer={
        <>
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
        </>
      }
    />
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
