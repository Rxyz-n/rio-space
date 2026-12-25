import { useState } from "preact/hooks";

import { Checkbox } from "@/components/ui/checkbox";
import { FieldGroup } from "@/components/ui/field-group";
import { NumberField } from "@/components/ui/number-field";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { TextField } from "@/components/ui/text-field";
import {
  countedTo,
  GACHA,
  gameName,
  MAX_POINT_MINUTES,
  MAX_STAMINA,
  newGame,
} from "@/components/widgets/stamina/model";
import { StaminaArt } from "@/components/widgets/stamina/stamina-art";
import { STAMINA_LOOKS, STAMINA_SHAPES } from "@/model/constants";
import type {
  CardData,
  GachaGame,
  StaminaGame,
  StaminaShape,
} from "@/model/types";
import { setData } from "@/store/actions";
import { clsx, newId, swap } from "@/utils";
import { ItemHeader } from "./item-header";
import { ItemList } from "./item-list";

const GAMES = {
  ...(Object.fromEntries(
    Object.entries(GACHA).map(([game, { name }]) => [game, name]),
  ) as Record<GachaGame, string>),
  custom: "Another game",
};
const SHAPES = Object.keys(STAMINA_SHAPES) as StaminaShape[];

interface Props {
  id: string;
  data: CardData["stamina"];
}

/** The look, and the games: one of them is picked to be changed, moved or deleted. How much stamina there is, is typed on the card. */
export function StaminaFields({ id, data }: Props) {
  const { look, games, showTitle } = data;
  const [edited, setEdited] = useState("");
  // -1 when none is picked, also when undo took it away.
  const at = games.findIndex((g) => g.id === edited);
  const game = games[at];
  const save = (next: StaminaGame[], key?: string) =>
    setData(id, { games: next }, key);
  const set = (patch: Partial<StaminaGame>, key?: string) =>
    save(
      games.with(at, { ...game, ...patch }),
      key && `${id}.${game.id}.${key}`,
    );
  /** How it refills: what it has by now stays the same. */
  const setRefill = (key: "max" | "minutes", value: number) =>
    set({ ...countedTo(game, Date.now()), [key]: value }, key);
  return (
    <>
      <Select
        label="Look"
        value={look}
        options={STAMINA_LOOKS}
        onChange={(next) => setData(id, { look: next })}
      />
      <Checkbox
        label="Show title"
        checked={showTitle}
        onChange={(next) => setData(id, { showTitle: next })}
      />
      <div class="mt-0.5 flex h-7 items-center text-dim">Games</div>
      <ItemList
        name="game"
        label="Games"
        items={games.map((g) => ({ id: g.id, text: gameName(g) }))}
        edited={edited}
        onEdit={setEdited}
      />
      {game && (
        // Keyed so a text being typed doesn't carry over to another game.
        <FieldGroup key={game.id}>
          <ItemHeader
            name="game"
            isFirst={at === 0}
            isLast={at === games.length - 1}
            onUp={() => save(swap(games, at, at - 1))}
            onDown={() => save(swap(games, at, at + 1))}
            onRemove={() => {
              const rest = games.toSpliced(at, 1);
              save(rest);
              setEdited((rest[at] ?? rest.at(-1))?.id ?? "");
            }}
          >
            <span class="mr-auto truncate px-2">{gameName(game)}</span>
          </ItemHeader>
          <Separator />
          <TextField
            tag="Name"
            label="Name on the card; empty for the game's own"
            value={game.name}
            placeholder={GACHA[game.game].name}
            onChange={(name) => set({ name })}
          />
          <Separator />
          <NumberField
            tag="Minutes per point"
            label="Minutes for one point of stamina"
            value={game.minutes}
            min={1}
            max={MAX_POINT_MINUTES}
            decimal
            onChange={(minutes) => setRefill("minutes", minutes)}
          />
          <Separator />
          <NumberField
            tag="Max"
            label="The most stamina it refills to"
            value={game.max}
            min={1}
            max={MAX_STAMINA}
            onChange={(max) => setRefill("max", max)}
          />
          <Separator />
          <ShapePicker
            value={game.shape}
            onChange={(shape) => set({ shape })}
          />
        </FieldGroup>
      )}
      <Select
        label="Add a game"
        value=""
        options={GAMES}
        placeholder="Add a game"
        onChange={(picked) => {
          const added = newGame(newId(), picked, Date.now());
          save([...games, added]);
          setEdited(added.id);
        }}
      />
      {look === "single" && games.length > 1 && (
        <p class="m-0 text-dim">
          Only the first game shows. Choose List to see them all.
        </p>
      )}
    </>
  );
}

interface ShapePickerProps {
  value: StaminaShape;
  onChange: (shape: StaminaShape) => void;
}

/** Every shape, small and full. */
const ShapePicker = ({ value, onChange }: ShapePickerProps) => (
  // biome-ignore lint/a11y/useSemanticElements: a fieldset can't be a flex row in every browser
  <div
    class="flex justify-between p-1 text-panel [--card-accent:var(--color-ink)] [--page-card:var(--color-panel)]"
    role="group"
    aria-label="Shape"
  >
    {SHAPES.map((shape) => (
      <button
        key={shape}
        type="button"
        class={clsx(
          "grid size-7 cursor-pointer place-items-center rounded-md border-0 bg-transparent p-0 hover:bg-line active:opacity-80 focus-ring",
          shape === value && "bg-line outline-2 outline-accent",
        )}
        title={STAMINA_SHAPES[shape]}
        aria-label={STAMINA_SHAPES[shape]}
        aria-pressed={shape === value}
        onClick={() => onChange(shape)}
      >
        <StaminaArt shape={shape} level={1} still class="h-5.5" />
      </button>
    ))}
  </div>
);
