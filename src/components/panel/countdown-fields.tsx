import { DateInput } from "@/components/ui/date-input";
import { FieldGroup } from "@/components/ui/field-group";
import { FieldInput } from "@/components/ui/field-input";
import { IconButton } from "@/components/ui/icon-button";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { COUNTDOWN_LOOKS, DEFAULT_DATA } from "@/model/constants";
import type { CardData, CountdownDate } from "@/model/types";
import { setData } from "@/store/actions";
import { newId } from "@/utils";

interface Props {
  id: string;
  data: CardData["countdown"];
}

/** The look, and the dates it counts down to. */
export function CountdownFields({ id, data: { look, dates } }: Props) {
  const save = (next: CountdownDate[]) => setData(id, { dates: next });
  return (
    <>
      <Select
        label="Look"
        value={look}
        options={COUNTDOWN_LOOKS}
        // Like another component: nothing changed on the parts is kept.
        onChange={(next) =>
          setData(id, { look: next, parts: DEFAULT_DATA.countdown.parts })
        }
      />
      <div class="mt-0.5 flex h-7 items-center justify-between text-dim">
        Dates
        <IconButton
          icon="plus"
          label="Add date"
          onClick={() => save([...dates, { id: newId(), title: "", day: "" }])}
        />
      </div>
      {dates.map((date, i) => {
        const set = (patch: Partial<CountdownDate>) =>
          save(dates.with(i, { ...date, ...patch }));
        return (
          <FieldGroup key={date.id}>
            <div class="flex h-7 items-center">
              <FieldInput
                class="px-2"
                label="Title"
                value={date.title}
                placeholder="Title"
                read={(text) => text.trim()}
                onCommit={(title) => set({ title })}
              />
              <IconButton
                icon="minus"
                label="Delete date"
                onClick={() => save(dates.toSpliced(i, 1))}
              />
            </div>
            <Separator />
            <DateInput
              class="h-7 text-dim"
              label="Date"
              value={date.day}
              onChange={(day) => set({ day })}
            />
          </FieldGroup>
        );
      })}
    </>
  );
}
