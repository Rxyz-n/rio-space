import type { ComponentChildren } from "preact";
import { useLayoutEffect, useState } from "preact/hooks";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FieldBox } from "@/components/ui/field-box";
import { FileField } from "@/components/ui/file-field";
import type { IconName } from "@/components/ui/icon";
import { ICON_NAMES, Icon } from "@/components/ui/icon";
import { useAddImages } from "@/hooks/use-add-images";
import { LOGO_NAMES } from "@/model/brands";
import { NO_ICON } from "@/model/constants";
import type { IconChoice } from "@/model/types";
import { ICON_SIDE } from "@/services/images";
import { findNames } from "@/utils";

const INPUT =
  "w-full min-w-0 border-0 bg-transparent p-0 outline-none selection:bg-accent selection:text-on-accent placeholder:text-dim";

interface Props {
  open: boolean;
  onClose: () => void;
  choice: IconChoice;
  /** Name of the icon shown when none is chosen, first in the list. */
  none: string;
  /** The app's icon shown when none is chosen: left out of the list, where `none` stands for it. */
  fallback?: IconName;
  draw: (choice: IconChoice) => ComponentChildren;
  onChange: (choice: IconChoice) => void;
}

/** The ways to choose an icon: one of the app's or a logo, found by its name, a text or an image. The same for every widget. */
export function IconDialog({
  open,
  onClose,
  choice,
  none,
  fallback,
  draw,
  onChange,
}: Props) {
  const [query, setQuery] = useState("");
  const { status, busy, add, clear } = useAddImages(ICON_SIDE);
  useLayoutEffect(() => {
    if (open) setQuery("");
  }, [open]);
  const { [fallback ?? ""]: _, ...glyphs } = ICON_NAMES;
  const apps: Record<string, string> = { "": none, ...glyphs };
  const foundApps = findNames(apps, query);
  const foundLogos = findNames(LOGO_NAMES, query);
  const pressed = (next: Partial<IconChoice>) =>
    Object.entries({ ...NO_ICON, ...next }).every(
      ([key, value]) => choice[key as keyof IconChoice] === value,
    );
  const close = () => {
    clear();
    onClose();
  };
  const pick = (next: Partial<IconChoice>) => {
    close();
    onChange({ ...NO_ICON, ...next });
  };
  const onSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget as HTMLFormElement);
    const icon = form.get("icon")!.toString().trim();
    if (icon) pick({ icon });
  };
  return (
    <Dialog open={open} title="Choose an icon" onClose={close}>
      <FieldBox class="gap-2 px-2">
        <span class="flex-none text-dim">
          <Icon name="search" />
        </span>
        <input
          class={INPUT}
          aria-label="Search icons"
          placeholder="Search icons"
          value={query}
          spellcheck={false}
          onInput={(e) => setQuery(e.currentTarget.value)}
        />
      </FieldBox>
      {/* The same height for any number of icons, so the dialog doesn't jump while typing. */}
      <div class="-mx-1 mt-2 h-80 max-h-[60vh] overflow-y-auto p-1 slim-scrollbar">
        {foundApps.length + foundLogos.length > 0 ? (
          <>
            <Choices
              title="App icons"
              keys={foundApps}
              names={apps}
              toChoice={(glyph) => ({ glyph })}
              {...{ draw, pressed, pick }}
            />
            <Choices
              title="Brand logos"
              keys={foundLogos}
              names={LOGO_NAMES}
              toChoice={(logo) => ({ logo })}
              {...{ draw, pressed, pick }}
            />
          </>
        ) : (
          <div class="grid h-full place-content-center justify-items-center gap-2 text-center text-dim">
            <Icon name="search" />
            <p class="m-0" role="status">
              No icon with that name
            </p>
            <Button onClick={() => setQuery("")}>Show all icons</Button>
          </div>
        )}
      </div>
      <form class="mt-3 flex gap-2" onSubmit={onSubmit}>
        <FieldBox class="px-2">
          <input
            // Keyed so it shows the icon in use each time.
            key={`${open} ${choice.icon}`}
            class={INPUT}
            name="icon"
            aria-label="Emoji, letter or image address"
            placeholder="Emoji, letter or image address"
            defaultValue={choice.icon}
            autocomplete="off"
            spellcheck={false}
          />
        </FieldBox>
        <Button submit>Use</Button>
      </form>
      <div class="mt-2 flex">
        <FileField
          accept="image/*"
          disabled={busy}
          onPick={async (files) => {
            const [image] = await add(files);
            if (image) pick({ image });
          }}
        >
          <Icon name="image" />
          Upload image
        </FileField>
      </div>
      {status && (
        <p class="m-0 mt-2 text-dim" role="status">
          {status}
        </p>
      )}
    </Dialog>
  );
}

interface ChoicesProps {
  title: string;
  /** The ones found, in this order. */
  keys: string[];
  names: Record<string, string>;
  toChoice: (key: string) => Partial<IconChoice>;
  draw: Props["draw"];
  pressed: (choice: Partial<IconChoice>) => boolean;
  pick: (choice: Partial<IconChoice>) => void;
}

/** One kind of icons, under its title; nothing when none was found. */
const Choices = ({
  title,
  keys,
  names,
  toChoice,
  draw,
  pressed,
  pick,
}: ChoicesProps) =>
  keys.length > 0 && (
    <section class="not-first:mt-3">
      <h3 class="m-0 mb-1 px-1 text-[11px] font-semibold text-dim">{title}</h3>
      <div class="grid grid-cols-4 gap-1">
        {keys.map((key) => (
          <button
            key={key}
            type="button"
            class="grid min-w-0 cursor-pointer justify-items-center gap-1.5 rounded-lg border-0 bg-transparent px-0 py-2.5 transition-colors hover:bg-field active:bg-line aria-pressed:bg-field aria-pressed:text-accent motion-reduce:transition-none focus-ring"
            aria-pressed={pressed(toChoice(key))}
            onClick={() => pick(toChoice(key))}
          >
            {draw({ ...NO_ICON, ...toChoice(key) })}
            <span class="max-w-full truncate text-[11px]">{names[key]}</span>
          </button>
        ))}
      </div>
    </section>
  );
