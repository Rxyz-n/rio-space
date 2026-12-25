import type { ComponentChildren } from "preact";

import { Button } from "@/components/ui/button";
import { FieldBox } from "@/components/ui/field-box";
import { INPUT } from "@/components/ui/field-input";
import type { IconName } from "@/components/ui/icon";
import { ICON_NAMES } from "@/components/ui/icon";
import { useDoc } from "@/hooks/use-doc";
import { LOGO_NAMES } from "@/model/brands";
import { NO_ICON } from "@/model/constants";
import type { IconChoice } from "@/model/types";
import { ICON_SIDE, imageName } from "@/services/images";
import { PickDialog } from "./pick-dialog";

interface Props {
  open: boolean;
  onClose: () => void;
  choice: IconChoice;
  /** Name of the icon shown when none is chosen, first in the list. Without it, that icon isn't in the list. */
  none?: string;
  /** The app's icon shown when none is chosen: left out of the list, where `none` stands for it. */
  fallback?: IconName;
  draw: (choice: IconChoice) => ComponentChildren;
  onChange: (choice: IconChoice) => void;
}

/** The ways to choose an icon: an image the page's icons use, one of the app's or a logo, found by its name, a text or another image. The same for every widget. */
export function IconDialog({
  open,
  onClose,
  choice,
  none,
  fallback,
  draw,
  onChange,
}: Props) {
  const { cards } = useDoc().doc;
  const icons = cards.flatMap((c): IconChoice[] =>
    c.type === "search" ? [c.data] : c.type === "shortcut" ? c.data.sites : [],
  );
  const images = Object.fromEntries(
    icons.filter((i) => i.image).map((i) => [i.image, imageName(i.image)]),
  );
  const { [fallback ?? ""]: _, ...glyphs } = ICON_NAMES;
  /** One choice for each name; `key`: what of an icon its id is. */
  const toChoices = (
    names: Record<string, string>,
    key: "image" | "glyph" | "logo",
  ) =>
    Object.entries(names).map(([id, name]) => {
      const next = { ...NO_ICON, [key]: id };
      return {
        id,
        name,
        picture: (
          <span class="grid size-12 place-items-center rounded-md bg-line/50">
            {draw(next)}
          </span>
        ),
        pressed: Object.entries(next).every(
          ([part, value]) => choice[part as keyof IconChoice] === value,
        ),
        onPick: () => onChange(next),
      };
    });
  const onSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget as HTMLFormElement);
    const icon = form.get("icon")!.toString().trim();
    if (!icon) return;
    onClose();
    onChange({ ...NO_ICON, icon });
  };
  return (
    <PickDialog
      open={open}
      onClose={onClose}
      title="Choose an icon"
      noun="icon"
      groups={[
        { title: "Your images", choices: toChoices(images, "image") },
        {
          title: "App icons",
          choices: toChoices(none ? { "": none, ...glyphs } : glyphs, "glyph"),
        },
        { title: "Brand logos", choices: toChoices(LOGO_NAMES, "logo") },
      ]}
      onImage={(image) => onChange({ ...NO_ICON, image })}
      maxSide={ICON_SIDE}
    >
      <form class="flex gap-2" onSubmit={onSubmit}>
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
    </PickDialog>
  );
}
