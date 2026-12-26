import { useLayoutEffect, useState } from "preact/hooks";

import { Dialog } from "@/components/ui/dialog";
import type { IconName } from "@/components/ui/icon";
import { Icon } from "@/components/ui/icon";
import { NoneFound, SearchField } from "@/components/ui/search-field";
import type { WidgetType } from "@/model/constants";
import { WIDGET_GROUPS, WIDGET_NAMES } from "@/model/constants";
import { nameHas } from "@/utils";

const ABOUT: Record<WidgetType, { icon: IconName; text: string }> = {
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
  group: { icon: "group", text: "Several widgets on one card" },
};

interface Props {
  open: boolean;
  title: string;
  /** A page has one cat at most. */
  hasPet: boolean;
  onClose: () => void;
  onPick: (type: WidgetType) => void;
}

/** A dialog to choose a widget: all of them in groups, found by their names or what they are for. */
export function WidgetDialog({ open, title, hasPet, onClose, onPick }: Props) {
  const [query, setQuery] = useState("");
  useLayoutEffect(() => {
    if (open) setQuery("");
  }, [open]);
  const found = Object.entries(WIDGET_GROUPS)
    .map(([title, types]) => ({
      title,
      types: types.filter(
        (t) => nameHas(WIDGET_NAMES[t], query) || nameHas(ABOUT[t].text, query),
      ),
    }))
    .filter((g) => g.types.length > 0);
  return (
    <Dialog
      open={open}
      title={title}
      // Each widget's text fits on one line.
      width="w-160"
      onClose={onClose}
    >
      <SearchField noun="widget" value={query} onChange={setQuery} />
      {/* The same height for any number of widgets, so the dialog doesn't jump while typing. It ends in the middle of a row, which shows there is more below. */}
      <div class="-mx-1 mt-2 h-164 max-h-[calc(100vh-140px)] overflow-y-auto p-1 slim-scrollbar">
        {found.map((g) => (
          <section key={g.title} class="not-first:mt-3">
            <h3 class="m-0 mb-1 px-1 text-[11px] font-semibold text-dim">
              {g.title}
            </h3>
            <div class="grid gap-2 sm:grid-cols-2">
              {g.types.map((type) => {
                const taken = type === "pet" && hasPet;
                return (
                  <button
                    key={type}
                    type="button"
                    disabled={taken}
                    class="flex cursor-pointer items-center gap-3 rounded-lg border border-line bg-line/30 p-2.5 text-start transition-colors hover:bg-line/50 active:bg-line disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none focus-ring"
                    onClick={() => {
                      onClose();
                      onPick(type);
                    }}
                  >
                    <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-line text-accent">
                      <Icon name={ABOUT[type].icon} />
                    </span>
                    <span>
                      <span class="block font-semibold">
                        {WIDGET_NAMES[type]}
                      </span>
                      <span class="block text-xs/[1.4] text-dim">
                        {taken ? "Already on this page" : ABOUT[type].text}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
        {found.length === 0 && (
          <NoneFound noun="widget" onReset={() => setQuery("")} />
        )}
      </div>
    </Dialog>
  );
}
