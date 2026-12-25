import { useState } from "preact/hooks";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FloatingBar } from "@/components/ui/floating-bar";
import type { IconName } from "@/components/ui/icon";
import { Icon } from "@/components/ui/icon";
import { Menu } from "@/components/ui/menu";
import { WIDGET_NAMES } from "@/model/constants";
import type { Card, Doc, Page, Size } from "@/model/types";
import { redo, undo } from "@/store";
import { addCard, setWidget } from "@/store/actions";
import { SHORTCUTS, shortcutText } from "@/utils/shortcuts";
import { PageColors } from "./page-colors";
import { PageMenu } from "./page-menu";

const WIDGETS = Object.keys(WIDGET_NAMES) as (keyof typeof WIDGET_NAMES)[];
const ABOUT: Record<
  keyof typeof WIDGET_NAMES,
  { icon: IconName; text: string }
> = {
  clock: { icon: "clock", text: "Current time and date" },
  "world-clock": { icon: "globe", text: "Day and night in other cities" },
  calendar: { icon: "calendar", text: "The month, with your tasks and dates" },
  countdown: { icon: "hourglass", text: "Time left until a date" },
  weather: { icon: "sun", text: "Forecast for your city" },
  greeting: { icon: "smile", text: "A hello for the time of day" },
  shortcut: { icon: "link", text: "Open a site in one click" },
  note: { icon: "note", text: "Quick thoughts, saved as you type" },
  todo: { icon: "todo", text: "A checklist of tasks" },
  progress: { icon: "progress", text: "What you watch, read or play" },
  habits: { icon: "sprout", text: "What you do every day" },
  stamina: { icon: "crystal", text: "When your game energy is full" },
  music: { icon: "music", text: "Songs from your computer" },
  games: { icon: "gamepad", text: "Giveaways ending soon" },
  airing: { icon: "tv", text: "New anime episodes this week" },
  focus: { icon: "timer", text: "Rounds of work and breaks" },
  pictures: { icon: "image", text: "Your photos and GIFs" },
  "cpu-ram": { icon: "cpu", text: "How busy your computer is" },
  battery: { icon: "battery", text: "Battery level, and if it's charging" },
  search: { icon: "search", text: "Search the web" },
  marquee: { icon: "marquee", text: "Words running across, or slanted" },
  "led-board": {
    icon: "ledBoard",
    text: "Words in dots of light, like a sign",
  },
  sticker: { icon: "sticker", text: "A cute picture, outlined like a cutout" },
  pet: { icon: "paw", text: "A cat that walks along your cards" },
};

interface Props {
  pages: Page[];
  /** Id of the page shown. */
  page: string;
  doc: Doc;
  /** The selected card. */
  card: Card | undefined;
  /** Room inside the frame's border. */
  size: Size;
  canUndo: boolean;
  canRedo: boolean;
  onSelect: (id: string) => void;
  onDone: () => void;
  onError: (text: string) => void;
}

export function Toolbar({
  pages,
  page,
  doc,
  card,
  size,
  canUndo,
  canRedo,
  onSelect,
  onDone,
  onError,
}: Props) {
  /** With an empty card selected, a widget goes into that card instead of a new one. */
  const blank = card?.type === "empty" ? card : undefined;
  const widgetLabel = blank ? "Add widget to this card" : "Add widget";
  const [picking, setPicking] = useState(false);
  return (
    <FloatingBar
      role="toolbar"
      aria-label="Edit"
      class="toolbar bottom-4 flex items-center gap-2 p-2 whitespace-nowrap"
    >
      <PageMenu pages={pages} page={page} doc={doc} onError={onError} />
      <span class="h-4 w-px bg-line" />
      <Menu
        label="Add card"
        groups={[
          ...(doc.components.length > 0
            ? [
                {
                  title: "Components",
                  items: doc.components.map((c) => ({
                    key: c.id,
                    text: c.name,
                    onPick: () => onSelect(addCard("empty", doc, size, c)),
                  })),
                },
              ]
            : []),
          {
            items: [
              {
                key: "blank",
                text: "Blank card",
                onPick: () => onSelect(addCard("empty", doc, size)),
              },
            ],
          },
        ]}
      >
        <Icon name="plus" />
        Card
      </Menu>
      <Button label={widgetLabel} onClick={() => setPicking(true)}>
        <Icon name="plus" />
        Widget
      </Button>
      <Dialog
        open={picking}
        title={widgetLabel}
        // Each widget's text fits on one line.
        width="w-160"
        onClose={() => setPicking(false)}
      >
        <div class="grid gap-2 sm:grid-cols-2">
          {WIDGETS.map((type) => (
            <button
              key={type}
              type="button"
              class="flex cursor-pointer items-center gap-3 rounded-lg border border-line bg-line/30 p-2.5 text-start transition-colors hover:bg-line/50 active:bg-line motion-reduce:transition-none focus-ring"
              onClick={() => {
                setPicking(false);
                if (blank) setWidget(blank.id, type);
                else onSelect(addCard(type, doc, size));
              }}
            >
              <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-line text-accent">
                <Icon name={ABOUT[type].icon} />
              </span>
              <span>
                <span class="block font-semibold">{WIDGET_NAMES[type]}</span>
                <span class="block text-xs/[1.4] text-dim">
                  {ABOUT[type].text}
                </span>
              </span>
            </button>
          ))}
        </div>
      </Dialog>
      <PageColors palette={doc.palette} />
      <Button
        disabled={!canUndo}
        onClick={undo}
        title={`Undo (${shortcutText(SHORTCUTS.undo)})`}
        label="Undo"
      >
        <Icon name="undo" />
      </Button>
      <Button
        disabled={!canRedo}
        onClick={redo}
        title={`Redo (${shortcutText(SHORTCUTS.redo)})`}
        label="Redo"
      >
        <Icon name="redo" />
      </Button>
      <Button variant="primary" onClick={onDone}>
        Done
      </Button>
    </FloatingBar>
  );
}
