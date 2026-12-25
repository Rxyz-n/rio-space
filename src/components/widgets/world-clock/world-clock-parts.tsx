import { SECONDARY } from "@/components/shared/styles";
import { Icon } from "@/components/ui/icon";
import type { City, Style } from "@/model/types";

export interface LookProps {
  cities: City[];
  /** In ms. */
  now: number;
  /** The card's look. */
  style: Style;
}

/** How far this computer's clock is ahead of UTC, in ms. */
export const offsetHere = (at: number) =>
  new Date(at).getTimezoneOffset() * -60_000;

/** For the times: bold, or as bold as the card when that is more. */
export const bold = ({ weight }: Style["text"]) => ({
  fontWeight: Math.max(700, weight),
});

interface Props {
  isDay: boolean;
}

/** The sun or the moon, 1em tall. */
export const DayIcon = ({ isDay }: Props) => (
  <span
    class={`flex-none [&>svg]:size-[1em] ${SECONDARY}`}
    role="img"
    aria-label={isDay ? "Day" : "Night"}
  >
    <Icon name={isDay ? "sun" : "moon"} />
  </span>
);
