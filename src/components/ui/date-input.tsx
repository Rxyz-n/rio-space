import { clsx } from "@/utils";

interface Props {
  label: string;
  /** YYYY-MM-DD, "" until chosen. */
  value: string;
  class?: string;
  onChange: (day: string) => void;
}

/** A date, typed or picked from the browser's calendar. It can be changed but not cleared. */
export const DateInput = ({
  label,
  value,
  class: extra = "",
  onChange,
}: Props) => (
  <input
    type="date"
    class={clsx(
      "w-full min-w-0 border-0 bg-transparent px-2 py-0 outline-none",
      extra,
    )}
    aria-label={label}
    title={label}
    // While a year is being typed it goes through 0002, 0020 and 0202: the limits make those invalid.
    min="1900-01-01"
    max="9999-12-31"
    value={value}
    onChange={(e) => {
      const { value: day, validity } = e.currentTarget;
      if (day && validity.valid) onChange(day);
    }}
    onKeyDown={(e) => {
      if (e.key !== "Enter" && e.key !== "Escape") return;
      e.stopPropagation();
      e.currentTarget.blur();
    }}
    onBlur={(e) => {
      e.currentTarget.value = value;
    }}
  />
);
