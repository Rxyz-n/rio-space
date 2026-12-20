import { Icon } from "./icon";

interface Props {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

export const Checkbox = ({ label, checked, disabled, onChange }: Props) => (
  <label class="flex min-h-5 items-center gap-2 has-disabled:opacity-50">
    <span class="relative flex-none">
      <input
        type="checkbox"
        class="peer m-0 block size-4 appearance-none rounded-[4px] border border-line bg-line/30 transition-colors hover:border-dim active:bg-line checked:border-accent checked:bg-accent checked:hover:bg-accent/90 checked:active:bg-accent/80 motion-reduce:transition-none disabled:pointer-events-none focus-ring outline-offset-1"
        disabled={disabled}
        checked={checked}
        onChange={(e) => onChange(e.currentTarget.checked)}
      />
      <span class="pointer-events-none absolute inset-0 text-on-accent opacity-0 peer-checked:opacity-100">
        <Icon name="check" />
      </span>
    </span>
    {label}
  </label>
);
