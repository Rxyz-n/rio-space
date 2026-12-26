import { useState } from "preact/hooks";

import { Checkbox } from "@/components/ui/checkbox";
import { FieldGroup } from "@/components/ui/field-group";
import { Select } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
import { isSameCity, isZone } from "@/components/widgets/world-clock/model";
import { WORLD_CLOCK_LOOKS } from "@/model/constants";
import type { CardData } from "@/model/types";
import { findPlace } from "@/services/weather";
import { addCity, setData } from "@/store/actions";
import { newId, swap } from "@/utils";
import { ItemHeader } from "./item-header";
import { ItemList } from "./item-list";

interface Props {
  id: string;
  data: CardData["world-clock"];
}

/** The look, and the cities: one of them is picked to be moved or deleted, and new ones are looked up by name. */
export function WorldClockFields({ id, data }: Props) {
  const { look, cities, showTitle } = data;
  const [edited, setEdited] = useState("");
  /** What is being looked up. */
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  // -1 when none is picked, also when undo took it away.
  const at = cities.findIndex((c) => c.id === edited);
  const save = (next: typeof cities) => setData(id, { cities: next });

  const add = async (text: string) => {
    if (!text || search) return;
    setSearch(text);
    setStatus("Looking for the city…");
    try {
      const place = await findPlace(text);
      if (place && isZone(place.zone)) {
        const { name, zone, lat, lon } = place;
        const city = { id: newId(), name, zone, lat, lon };
        const same = cities.find((c) => isSameCity(c, city));
        if (!same) addCity(id, city);
        setStatus(same ? `“${same.name}” is already in the list.` : "");
      } else setStatus(`Can't find “${text}”.`);
    } catch {
      setStatus("Can't look for cities now. Check your connection.");
    }
    setSearch("");
  };
  return (
    <>
      <Select
        label="Look"
        value={look}
        options={WORLD_CLOCK_LOOKS}
        onChange={(next) => setData(id, { look: next })}
      />
      <Checkbox
        label="Show title"
        checked={showTitle}
        onChange={(next) => setData(id, { showTitle: next })}
      />
      <div class="mt-0.5 flex h-7 items-center text-dim">Cities</div>
      <ItemList
        name="city"
        label="Cities"
        items={cities.map(({ id, name }) => ({ id, text: name }))}
        edited={edited}
        onEdit={setEdited}
      />
      {cities[at] && (
        <FieldGroup>
          <ItemHeader
            name="city"
            isFirst={at === 0}
            isLast={at === cities.length - 1}
            onUp={() => save(swap(cities, at, at - 1))}
            onDown={() => save(swap(cities, at, at + 1))}
            onRemove={() => {
              const rest = cities.toSpliced(at, 1);
              save(rest);
              setEdited((rest[at] ?? rest.at(-1))?.id ?? "");
            }}
          >
            <span class="mr-auto truncate px-2">{cities[at].name}</span>
          </ItemHeader>
        </FieldGroup>
      )}
      <div class="flex">
        <TextField
          tag="Add"
          label="Add a city; add a region or country to tell apart places with the same name"
          value={search}
          placeholder="Paris, or Paris, Texas"
          onChange={add}
        />
      </div>
      {status && (
        <p class="m-0 text-dim" role="status">
          {status}
        </p>
      )}
    </>
  );
}
