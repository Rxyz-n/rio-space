import { FieldGroup } from "@/components/ui/field-group";
import { IconButton } from "@/components/ui/icon-button";
import { NumberField } from "@/components/ui/number-field";
import { Section } from "@/components/ui/section";
import { Select } from "@/components/ui/select";
import {
  DEFAULT_EFFECT,
  EFFECT_AMOUNTS,
  EFFECT_COLORS,
  EFFECTS,
  MAX_EFFECT_SPEED,
  MIN_EFFECT_SPEED,
} from "@/model/constants";
import { isParticles } from "@/model/effect";
import type { Effect } from "@/model/types";
import { clsx } from "@/utils";
import { ColorField } from "./color-field";

interface Props {
  effect: Effect;
  /** On the page: it goes under or over the cards, not the content. */
  page?: boolean;
  onReset?: () => void;
  onChange: (effect: Effect, key?: string) => void;
}

/** Only a button to add one until there is one, like the fills. */
export function EffectSection({ effect, page, onReset, onChange }: Props) {
  const { type } = effect;
  const set = (patch: Partial<Effect>, key?: string) =>
    onChange({ ...effect, ...patch }, key);
  // Waves, Hex and Circuit are drawn once, not made of many small things.
  const counted = isParticles(type);
  const place = (
    <Select
      label={`Under or over the ${page ? "cards" : "content"}`}
      value={effect.over ? "over" : "under"}
      options={{ under: "Under", over: "Over" }}
      onChange={(next) => set({ over: next === "over" })}
    />
  );
  return (
    <Section
      title="Effect"
      onReset={onReset}
      action={
        type === "none" && (
          <IconButton
            icon="plus"
            label="Add effect"
            onClick={() => set({ type: "sakura" })}
          />
        )
      }
    >
      {type !== "none" && (
        <FieldGroup>
          <div class="flex items-center">
            <div class="mr-auto w-24">
              <Select
                label="Effect"
                value={type}
                options={EFFECTS}
                onChange={(next) => set({ type: next })}
              />
            </div>
            <IconButton
              icon="minus"
              label="Delete effect"
              onClick={() => onChange(DEFAULT_EFFECT)}
            />
          </div>
          <div class="field-cells">
            {counted && (
              <Select
                label="Amount"
                value={effect.amount}
                options={EFFECT_AMOUNTS}
                onChange={(amount) => set({ amount })}
              />
            )}
            <NumberField
              tag="Speed %"
              label="Speed, in % of the usual"
              min={MIN_EFFECT_SPEED}
              max={MAX_EFFECT_SPEED}
              value={effect.speed}
              onChange={(speed) => set({ speed }, "speed")}
            />
            {!counted && place}
            <div class={clsx(!counted && "col-span-2")}>
              <ColorField
                label="Effect color; clear it for Auto"
                value={effect.color || EFFECT_COLORS[type]}
                auto={!effect.color}
                onAuto={() => set({ color: "" })}
                onChange={(color) => set({ color }, "color")}
              />
            </div>
            {counted && place}
          </div>
        </FieldGroup>
      )}
    </Section>
  );
}
