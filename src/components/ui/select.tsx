import { clsx } from "@/utils";
import { Icon } from "./icon";

/** Lets CSS style the popup (Chrome 135+); older versions keep the browser's own popup and arrow. */
const CUSTOM =
  "[appearance:base-select] [&::picker-icon]:hidden [&::picker(select)]:[appearance:base-select]";
const POPUP =
  "[&::picker(select)]:my-1 [&::picker(select)]:rounded-md [&::picker(select)]:border [&::picker(select)]:border-solid [&::picker(select)]:border-line [&::picker(select)]:bg-panel [&::picker(select)]:p-1 [&::picker(select)]:shadow-xl [&::picker(select)]:shadow-shade/40";

interface Props<T extends string> {
  label: string;
  value: NoInfer<T> | "";
  /** Value → displayed text, in list order. */
  options: Record<T, string>;
  /** Shown for the value "", for a list that adds what is picked. */
  placeholder?: string;
  /** Splits the list under titles: title → values, in order. */
  groups?: Record<string, T[]>;
  /** Layout classes within a row, e.g. "w-24". */
  class?: string;
  onChange: (value: T) => void;
}

export function Select<T extends string>({
  label,
  value,
  options,
  placeholder,
  groups,
  class: place = "",
  onChange,
}: Props<T>) {
  const option = (key: T) => (
    <option
      key={key}
      value={key}
      class="flex h-7 cursor-pointer items-center justify-between gap-3 rounded-md px-2 outline-none hover:bg-field focus-visible:bg-field active:bg-line [&::checkmark]:hidden"
    >
      {options[key]}
      {key === value && <Icon name="check" />}
    </option>
  );
  return (
    <select
      class={clsx(
        "h-7 cursor-pointer rounded-md border border-line bg-line/30 px-1 transition-colors hover:bg-line/50 active:bg-line motion-reduce:transition-none focus-ring",
        CUSTOM,
        POPUP,
        place,
      )}
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.currentTarget.value as T)}
      onKeyDown={(e) => {
        // Focus is on an option while the popup is open: Esc only closes the popup, it doesn't leave edit mode.
        if (e.key === "Escape" && e.target !== e.currentTarget)
          e.stopPropagation();
      }}
    >
      <button
        type="button"
        class="flex w-full min-w-0 cursor-pointer items-center justify-between border-0 bg-transparent p-0 pl-1 text-dim [&>svg]:shrink-0"
      >
        <span class="min-w-0 truncate text-ink">
          {value ? options[value] : placeholder}
        </span>
        <Icon name="down" />
      </button>
      {placeholder && (
        <option value="" hidden>
          {placeholder}
        </option>
      )}
      {groups
        ? Object.entries(groups).map(([title, keys]) => (
            // The label is for the browser's own popup, the legend for the styled one.
            <optgroup key={title} label={title}>
              <legend class="flex h-7 items-center px-2 text-[11px] font-semibold text-dim">
                {title}
              </legend>
              {keys.map(option)}
            </optgroup>
          ))
        : (Object.keys(options) as T[]).map(option)}
    </select>
  );
}
