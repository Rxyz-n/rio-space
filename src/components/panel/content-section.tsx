import { Fragment } from "preact";

import { Checkbox } from "@/components/ui/checkbox";
import { FieldGrid } from "@/components/ui/field-grid";
import { FieldGroup } from "@/components/ui/field-group";
import { IconButton } from "@/components/ui/icon-button";
import { NumberField } from "@/components/ui/number-field";
import { Section } from "@/components/ui/section";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { TextField } from "@/components/ui/text-field";
import {
  CLOCK_FACES,
  DEFAULT_DATA,
  FOCUS_LOOKS,
  GAMES_LOOKS,
  GREETING_LOOKS,
  PROGRESS_LOOKS,
  ROW_NAMES,
  SEARCH_PLACEHOLDER,
  SYSTEM_LOOKS,
  WIDGET_NAMES,
} from "@/model/constants";
import { MAX_MINUTES, MAX_ROUNDS } from "@/model/focus";
import type { Card, CardData, CardType } from "@/model/types";
import { setData, setFocus, setWidget } from "@/store/actions";
import { safeUrl } from "@/utils";
import { AddDelete } from "./add-delete";
import { CountdownFields } from "./countdown-fields";
import { PicturesFields } from "./pictures-fields";
import { SearchIconField } from "./search-icon-field";

interface Props {
  card: Card;
}

/** The widget in a card, plus its settings. Calendars have none; nor do notes and to-do lists, which are filled in right on the card. */
export function ContentSection({ card }: Props) {
  return (
    <Section
      title="Content"
      action={
        <AddDelete
          name="widget"
          present={card.type !== "empty"}
          onAdd={() => setWidget(card.id, "clock")}
          onDelete={() => setWidget(card.id, "empty")}
        />
      }
    >
      {card.type !== "empty" && (
        <Select
          label="Widget"
          value={card.type}
          options={WIDGET_NAMES}
          onChange={(type) => setWidget(card.id, type)}
        />
      )}
      {card.type === "clock" && <ClockFields id={card.id} data={card.data} />}
      {card.type === "countdown" && (
        <CountdownFields id={card.id} data={card.data} />
      )}
      {card.type === "weather" && (
        <div class="grid gap-2">
          <TextField
            tag="City"
            label="City; add a region or country to tell apart places with the same name"
            value={card.data.city}
            placeholder="Hanoi"
            onChange={(city) => setData(card.id, { city })}
          />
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
      {card.type === "link" && <LinkFields id={card.id} data={card.data} />}
      {card.type === "progress" && (
        <Select
          label="Look"
          value={card.data.look}
          options={PROGRESS_LOOKS}
          onChange={(look) => setData(card.id, { look })}
        />
      )}
      {card.type === "games" && (
        <div class="grid gap-2">
          <Select
            label="Look"
            value={card.data.look}
            options={GAMES_LOOKS}
            onChange={(look) => setData(card.id, { look })}
          />
          {/* Required by GamerPower to use its data. */}
          <Credit href="https://www.gamerpower.com/">
            Giveaways by GamerPower.com
          </Credit>
        </div>
      )}
      {card.type === "focus" && <FocusFields id={card.id} data={card.data} />}
      {card.type === "pictures" && (
        // Keyed so a message about one card's files doesn't carry over to another card.
        <PicturesFields key={card.id} id={card.id} data={card.data} />
      )}
      {card.type === "system" && <SystemFields id={card.id} data={card.data} />}
      {card.type === "search" && (
        <div class="flex gap-2">
          <SearchIconField
            icon={card.data.icon}
            onChange={(icon) => setData(card.id, { icon })}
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
        // Like another component: nothing changed on the parts is kept.
        onChange={(face) => set({ face, parts: DEFAULT_DATA.clock.parts })}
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

function SystemFields({ id, data }: FieldsProps<"system">) {
  const { look, rows } = data;
  const set = (patch: Partial<CardData["system"]>) => setData(id, patch);
  const sides = look === "hardware" ? (["right", "left"] as const) : null;
  return (
    <>
      <Select
        label="Look"
        value={look}
        options={SYSTEM_LOOKS}
        // Like another component: nothing changed on the rows and parts is kept.
        onChange={(next) => set({ ...DEFAULT_DATA.system, look: next })}
      />
      <FieldGroup>
        {rows.map((row, i) => {
          const name = ROW_NAMES[row.id];
          const to = (sides ?? (["down", "up"] as const))[i];
          return (
            // Keyed by place, so the button just pressed keeps the focus.
            <Fragment key={i}>
              {i > 0 && <Separator />}
              <div class="flex h-7 items-center pl-2">
                <span class="flex-1">{name}</span>
                <IconButton
                  icon={to}
                  label={`Move ${name} ${to}`}
                  onClick={() => set({ rows: rows.toReversed() })}
                />
                <IconButton
                  icon={row.visible ? "eye" : "eyeOff"}
                  label={`${row.visible ? "Hide" : "Show"} ${name}`}
                  onClick={() =>
                    set({
                      rows: rows.map((r) =>
                        r === row ? { ...r, visible: !r.visible } : r,
                      ),
                    })
                  }
                />
              </div>
            </Fragment>
          );
        })}
      </FieldGroup>
    </>
  );
}

function LinkFields({ id, data }: FieldsProps<"link">) {
  const set = (patch: Partial<CardData["link"]>) => setData(id, patch);
  return (
    <>
      <div class="grid gap-2">
        <TextField
          tag="URL"
          label="Address"
          value={data.url}
          placeholder="example.com"
          read={(text) => (text.trim() ? safeUrl(text) || null : "")}
          onChange={(url) => set({ url })}
        />
        <TextField
          tag="Title"
          label="Title"
          value={data.title}
          placeholder="Website name"
          onChange={(title) => set({ title })}
        />
        <TextField
          tag="Icon"
          label="Icon: an emoji, a letter or an image address"
          value={data.icon}
          placeholder="Website icon"
          onChange={(icon) => set({ icon })}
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
