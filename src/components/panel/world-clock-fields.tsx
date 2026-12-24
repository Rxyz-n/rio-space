import { useState } from "preact/hooks";

import { Checkbox } from "@/components/ui/checkbox";
import { FieldGroup } from "@/components/ui/field-group";
import { Select } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
import { WORLD_CLOCK_LOOKS } from "@/model/constants";
import type { CardData } from "@/model/types";
import { isZone } from "@/model/world-clock";
import { findPlace } from "@/services/weather";
import { addCity, setData } from "@/store/actions";
import { clsx, newId, swap } from "@/utils";
import { ItemHeader } from "./item-header";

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
        addCity(id, { id: newId(), name, zone, lat, lon });
        setStatus("");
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
      {cities.length > 0 && (
        <ul class="m-0 grid list-none gap-1 p-0" aria-label="Cities">
          {cities.map((city, i) => (
            <li key={city.id}>
              <button
                type="button"
                class={clsx(
                  "flex h-7 w-full min-w-0 cursor-pointer items-center rounded-md border border-solid border-line bg-line/30 px-2 text-left text-ink hover:border-dim active:opacity-80 focus-ring focus-visible:outline-offset-2",
                  i === at && "outline-2 outline-accent",
                )}
                aria-label={`Edit city ${i + 1}: ${city.name}`}
                aria-pressed={i === at}
                onClick={() => setEdited(i === at ? "" : city.id)}
              >
                <span class="truncate">{city.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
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
