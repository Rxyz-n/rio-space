import { NamedRow } from "@/components/ui/named-row";
import { Section } from "@/components/ui/section";
import { Select } from "@/components/ui/select";
import { PET_EARS, PET_FUR, PET_MOODS } from "@/model/constants";
import type { CardOf } from "@/model/types";
import { setData } from "@/store/actions";
import { ColorField } from "./color-field";

/** The cat of a Pixel pet. */
export const CatSection = ({ card: { id, data } }: { card: CardOf<"pet"> }) => (
  <Section title="Cat">
    <div class="grid gap-2">
      <NamedRow name="Mood">
        <Select
          class="min-w-0 flex-1"
          label="How much it moves about"
          value={data.mood}
          options={PET_MOODS}
          onChange={(mood) => setData<"pet">(id, { mood })}
        />
      </NamedRow>
      <NamedRow name="Fur">
        <ColorField
          label="Color of its fur; clear it for Auto"
          value={data.fur || PET_FUR}
          auto={!data.fur}
          onAuto={() => setData<"pet">(id, { fur: "" })}
          onChange={(fur) => setData<"pet">(id, { fur }, "fur")}
        />
      </NamedRow>
      <NamedRow name="Ears">
        <ColorField
          label="Color of its ears and umbrella; clear it for Auto"
          value={data.ears || PET_EARS}
          auto={!data.ears}
          onAuto={() => setData<"pet">(id, { ears: "" })}
          onChange={(ears) => setData<"pet">(id, { ears }, "ears")}
        />
      </NamedRow>
    </div>
  </Section>
);
