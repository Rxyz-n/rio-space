import { Checkbox } from "@/components/ui/checkbox";
import { FieldGrid } from "@/components/ui/field-grid";
import { FieldGroup } from "@/components/ui/field-group";
import { NumberField } from "@/components/ui/number-field";
import { Section } from "@/components/ui/section";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { TextField } from "@/components/ui/text-field";
import { MAX_MINUTES, MAX_ROUNDS } from "@/components/widgets/focus/model";
import {
  BATTERY_LOOKS,
  CLOCK_FACES,
  CPU_RAM_LOOKS,
  FOCUS_LOOKS,
  GAMES_LOOKS,
  GREETING_LOOKS,
  HABITS_LOOKS,
  PROGRESS_LOOKS,
  SEARCH_PLACEHOLDER,
  WEATHER_LOOKS,
  WIDGET_GROUPS,
  WIDGET_NAMES,
} from "@/model/constants";
import type { Card, CardData, CardType, Style } from "@/model/types";
import { setData, setFocus, setWidget } from "@/store/actions";
import { AddDelete } from "./add-delete";
import { AiringFields } from "./airing-fields";
import { CountdownFields } from "./countdown-fields";
import { LedFields } from "./led-fields";
import { MarqueeFields } from "./marquee-fields";
import { MusicFields } from "./music-fields";
import { PicturesFields } from "./pictures-fields";
import { SearchIconField } from "./search-icon-field";
import { ShortcutFields } from "./shortcut-fields";
import { StaminaFields } from "./stamina-fields";
import { StickerFields } from "./sticker-fields";
import { WorldClockFields } from "./world-clock-fields";

/** The widgets that can take each other's place in a card. */
const { Special, ...SWAPPED } = WIDGET_GROUPS;

interface Props {
  card: Card;
  /** The card's text style as it shows, with its Auto colors taken from the page. */
  text: Style["text"];
}

/** The widget in a card, plus its settings. Calendars have none; nor do notes, which are filled in right on the card. */
export function ContentSection({ card, text }: Props) {
  const special = card.type !== "empty" && Special.includes(card.type);
  return (
    <Section
      title="Content"
      action={
        !special && (
          <AddDelete
            name="widget"
            present={card.type !== "empty"}
            onAdd={() => setWidget(card.id, "clock")}
            onDelete={() => setWidget(card.id, "empty")}
          />
        )
      }
    >
      {card.type !== "empty" && !special && (
        <Select
          label="Widget"
          value={card.type}
          options={WIDGET_NAMES}
          groups={SWAPPED}
          onChange={(type) => setWidget(card.id, type)}
        />
      )}
      {card.type === "clock" && <ClockFields id={card.id} data={card.data} />}
      {card.type === "world-clock" && (
        // Keyed so a message about one card's search doesn't carry over to another card.
        <div key={card.id} class="grid gap-2">
          <WorldClockFields id={card.id} data={card.data} />
          <Credit href="https://open-meteo.com/">Cities by Open-Meteo</Credit>
        </div>
      )}
      {card.type === "countdown" && (
        <CountdownFields id={card.id} data={card.data} />
      )}
      {card.type === "weather" && (
        <div class="grid gap-2">
          <FieldGroup>
            <Select
              label="Look"
              value={card.data.look}
              options={WEATHER_LOOKS}
              onChange={(look) => setData(card.id, { look })}
            />
            <Separator />
            <TextField
              tag="City"
              label="City; add a region or country to tell apart places with the same name"
              value={card.data.city}
              placeholder="Hanoi"
              onChange={(city) => setData(card.id, { city })}
            />
          </FieldGroup>
          {/* Required by the data's license, CC BY 4.0. */}
          <Credit href="https://open-meteo.com/">
            Weather data by Open-Meteo
          </Credit>
        </div>
      )}
      {card.type === "greeting" && (
        <FieldGroup>
          <Select
            label="Look"
            value={card.data.look}
            options={GREETING_LOOKS}
            onChange={(look) => setData(card.id, { look })}
          />
          <Separator />
          <TextField
            tag="Name"
            label="Name to greet"
            value={card.data.name}
            placeholder="Your name"
            onChange={(name) => setData(card.id, { name })}
          />
        </FieldGroup>
      )}
      {card.type === "shortcut" && (
        // Keyed so the site being edited is the first one again on another card.
        <ShortcutFields key={card.id} id={card.id} data={card.data} />
      )}
      {card.type === "todo" && (
        <Checkbox
          label="Show title"
          checked={card.data.showTitle}
          onChange={(showTitle) => setData(card.id, { showTitle })}
        />
      )}
      {card.type === "progress" && (
        <div class="grid gap-2">
          <Select
            label="Look"
            value={card.data.look}
            options={PROGRESS_LOOKS}
            onChange={(look) => setData(card.id, { look })}
          />
          <Checkbox
            label="Show title"
            checked={card.data.showTitle}
            onChange={(showTitle) => setData(card.id, { showTitle })}
          />
        </div>
      )}
      {card.type === "habits" && (
        <div class="grid gap-2">
          <Select
            label="Look"
            value={card.data.look}
            options={HABITS_LOOKS}
            onChange={(look) => setData(card.id, { look })}
          />
          <Checkbox
            label="Show title"
            checked={card.data.showTitle}
            onChange={(showTitle) => setData(card.id, { showTitle })}
          />
        </div>
      )}
      {card.type === "stamina" && (
        // Keyed so the game being edited doesn't carry over to another card.
        <div key={card.id} class="grid gap-2">
          <StaminaFields id={card.id} data={card.data} />
        </div>
      )}
      {card.type === "music" && (
        // Keyed so a message about one card's files doesn't carry over to another card.
        <MusicFields key={card.id} id={card.id} data={card.data} />
      )}
      {card.type === "games" && (
        <div class="grid gap-2">
          <Select
            label="Look"
            value={card.data.look}
            options={GAMES_LOOKS}
            onChange={(look) => setData(card.id, { look })}
          />
          {card.data.look !== "spotlight" && (
            <Checkbox
              label="Show title"
              checked={card.data.showTitle}
              onChange={(showTitle) => setData(card.id, { showTitle })}
            />
          )}
          {/* Required by GamerPower to use its data. */}
          <Credit href="https://www.gamerpower.com/">
            Giveaways by GamerPower.com
          </Credit>
        </div>
      )}
      {card.type === "airing" && (
        <div class="grid gap-2">
          <AiringFields id={card.id} data={card.data} />
          <Credit href="https://anilist.co/">Schedule by AniList</Credit>
        </div>
      )}
      {card.type === "focus" && <FocusFields id={card.id} data={card.data} />}
      {card.type === "pictures" && (
        // Keyed so a message about one card's files doesn't carry over to another card.
        <PicturesFields key={card.id} id={card.id} data={card.data} />
      )}
      {card.type === "cpu-ram" && (
        <Select
          label="Look"
          value={card.data.look}
          options={CPU_RAM_LOOKS}
          onChange={(look) => setData(card.id, { look })}
        />
      )}
      {card.type === "battery" && (
        <Select
          label="Look"
          value={card.data.look}
          options={BATTERY_LOOKS}
          onChange={(look) => setData(card.id, { look })}
        />
      )}
      {card.type === "search" && (
        <div class="flex gap-2">
          <SearchIconField
            choice={card.data}
            onChange={(choice) => setData(card.id, choice)}
          />
          <TextField
            tag="Text"
            label="Placeholder: the faint text shown while the box is empty"
            value={card.data.placeholder}
            placeholder={SEARCH_PLACEHOLDER}
            onChange={(placeholder) => setData(card.id, { placeholder })}
          />
        </div>
      )}
      {card.type === "marquee" && (
        // Keyed so the phrase being edited doesn't carry over to another card.
        <MarqueeFields
          key={card.id}
          id={card.id}
          data={card.data}
          text={text}
        />
      )}
      {card.type === "led-board" && (
        // Keyed so the phrase being edited doesn't carry over to another card.
        <LedFields key={card.id} id={card.id} data={card.data} text={text} />
      )}
      {card.type === "sticker" && (
        <StickerFields id={card.id} data={card.data} />
      )}
    </Section>
  );
}

interface CreditProps {
  href: string;
  children: string;
}

/** Link to where a widget's data comes from. */
const Credit = ({ href, children }: CreditProps) => (
  <a
    class="justify-self-start rounded-sm text-dim hover:text-ink focus-ring"
    href={href}
    target="_blank"
    rel="noreferrer"
  >
    {children}
  </a>
);

interface FieldsProps<T extends CardType> {
  /** The card's id. */
  id: string;
  data: CardData[T];
}

function ClockFields({ id, data }: FieldsProps<"clock">) {
  const set = (patch: Partial<CardData["clock"]>) => setData(id, patch);
  return (
    <>
      <Select
        label="Clock face"
        value={data.face}
        options={CLOCK_FACES}
        onChange={(face) => set({ face })}
      />
      <Checkbox
        label="Show date"
        checked={data.showDate}
        onChange={(showDate) => set({ showDate })}
      />
      <Checkbox
        label="Show seconds"
        checked={data.seconds}
        onChange={(seconds) => set({ seconds })}
      />
      {data.face !== "analog" && (
        <Checkbox
          label="Use 12-hour clock"
          checked={data.hour12}
          onChange={(hour12) => set({ hour12 })}
        />
      )}
    </>
  );
}

function FocusFields({ id, data }: FieldsProps<"focus">) {
  const number = (
    key: Exclude<keyof CardData["focus"], "look">,
    tag: string,
    label: string,
    max = MAX_MINUTES,
  ) => (
    <NumberField
      tag={tag}
      label={label}
      min={1}
      max={max}
      whole
      value={data[key]}
      onChange={(n) => setFocus(id, { [key]: n }, key)}
    />
  );
  return (
    <>
      <Select
        label="Look"
        value={data.look}
        options={FOCUS_LOOKS}
        onChange={(look) => setFocus(id, { look })}
      />
      <div class="mt-0.5 flex h-7 items-center text-dim">
        Minutes and rounds
      </div>
      <FieldGrid>
        {number("work", "Focus", "Focus: minutes of each round")}
        {number("rest", "Break", "Break: minutes after each round")}
        {number(
          "longRest",
          "Long break",
          "Long break: minutes after the last round",
        )}
        {number(
          "rounds",
          "Rounds",
          "Rounds of focus before the long break",
          MAX_ROUNDS,
        )}
      </FieldGrid>
    </>
  );
}
