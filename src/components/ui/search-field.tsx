import { Button } from "./button";
import { FieldBox } from "./field-box";
import { INPUT } from "./field-input";
import { Icon } from "./icon";

interface Props {
  /** What is searched, "icon" or "widget", for the texts. */
  noun: string;
  value: string;
  onChange: (value: string) => void;
}

/** The search box on top of a dialog with things to choose from. */
export const SearchField = ({ noun, value, onChange }: Props) => (
  <FieldBox class="gap-2 px-2">
    <span class="flex-none text-dim">
      <Icon name="search" />
    </span>
    <input
      class={INPUT}
      aria-label={`Search ${noun}s`}
      placeholder={`Search ${noun}s`}
      value={value}
      spellcheck={false}
      onInput={(e) => onChange(e.currentTarget.value)}
    />
  </FieldBox>
);

/** Shown in place of the choices when none matches. */
export const NoneFound = ({
  noun,
  onReset,
}: {
  noun: string;
  onReset: () => void;
}) => (
  <div class="grid h-full place-content-center justify-items-center gap-2 text-center text-dim">
    <Icon name="search" />
    <p class="m-0" role="status">
      No {noun} with that name
    </p>
    <Button onClick={onReset}>Show all {noun}s</Button>
  </div>
);
