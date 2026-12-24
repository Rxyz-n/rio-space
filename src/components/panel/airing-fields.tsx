import { Checkbox } from "@/components/ui/checkbox";
import { Select } from "@/components/ui/select";
import {
  AIRING_COUNTRIES,
  AIRING_FANS,
  AIRING_FORMATS,
  AIRING_LOOKS,
} from "@/model/constants";
import type { CardData } from "@/model/types";
import { setData } from "@/store/actions";
import { clsx } from "@/utils";

interface Props {
  id: string;
  data: CardData["airing"];
}

/** A group's name close above its field. */
const GROUP = "mt-0.5 grid gap-1 [&>span]:text-dim";

/** The look, which shows to keep, and the title. */
export function AiringFields({ id, data }: Props) {
  const set = (patch: Partial<CardData["airing"]>) => setData(id, patch);
  return (
    <>
      <Select
        label="Look"
        value={data.look}
        options={AIRING_LOOKS}
        onChange={(look) => set({ look })}
      />
      <div class={GROUP}>
        <span>Made in</span>
        <Choices
          label="Made in"
          options={AIRING_COUNTRIES}
          chosen={data.countries}
          onChange={(countries) => set({ countries })}
        />
      </div>
      <div class={GROUP}>
        <span>Formats</span>
        <Choices
          label="Formats"
          options={AIRING_FORMATS}
          chosen={data.formats}
          onChange={(formats) => set({ formats })}
        />
      </div>
      <div class={GROUP}>
        <span>Fans on AniList</span>
        <Select
          label="Fans on AniList"
          value={data.fans}
          options={AIRING_FANS}
          onChange={(fans) => set({ fans })}
        />
      </div>
      <Checkbox
        label="Show title"
        checked={data.showTitle}
        onChange={(showTitle) => set({ showTitle })}
      />
    </>
  );
}

interface ChoicesProps<T extends string> {
  label: string;
  options: Record<T, string>;
  chosen: T[];
  onChange: (chosen: T[]) => void;
}

/** Joined buttons, as many of them on as wanted, like macOS's segmented control that selects any: those on are lighter and in bold. The chosen ones stay in the options' order. */
function Choices<T extends string>({
  label,
  options,
  chosen,
  onChange,
}: ChoicesProps<T>) {
  const keys = Object.keys(options) as T[];
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset can't be laid out like this
    <div
      role="group"
      aria-label={label}
      class="flex h-7 overflow-hidden rounded-md border border-line bg-line/30"
    >
      {keys.map((key, i) => {
        const on = chosen.includes(key);
        return (
          <button
            key={key}
            type="button"
            aria-pressed={on}
            class={clsx(
              "min-w-0 flex-1 cursor-pointer truncate px-1 transition-colors motion-reduce:transition-none focus-ring -outline-offset-2",
              // One class for the border each: clsx doesn't settle two setting the same property.
              i > 0
                ? "border-solid border-line [border-width:0_0_0_1px]"
                : "border-0",
              on
                ? "bg-line font-semibold text-ink active:bg-line/50"
                : "bg-transparent text-dim hover:bg-line/50 hover:text-ink active:bg-line",
            )}
            onClick={() =>
              onChange(
                keys.filter((k) => (k === key ? !on : chosen.includes(k))),
              )
            }
          >
            {options[key]}
          </button>
        );
      })}
    </div>
  );
}
