import type { IconName } from "@/components/ui/icon";
import { Icon } from "@/components/ui/icon";
import { SearchDialog } from "@/components/ui/search-dialog";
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
  const toChoice = (type: WidgetType) => {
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
          <span class="block font-semibold">{WIDGET_NAMES[type]}</span>
          <span class="block text-xs/[1.4] text-dim">
            {taken ? "Already on this page" : ABOUT[type].text}
          </span>
        </span>
      </button>
    );
  };
  return (
    <SearchDialog
      open={open}
      title={title}
      noun="widget"
      grid="grid gap-2 sm:grid-cols-2"
      find={(query) =>
        Object.entries(WIDGET_GROUPS).map(([title, types]) => ({
          title,
          choices: types
            .filter(
              (t) =>
                nameHas(WIDGET_NAMES[t], query) ||
                nameHas(ABOUT[t].text, query),
            )
            .map(toChoice),
        }))
      }
      onClose={onClose}
    />
  );
}
