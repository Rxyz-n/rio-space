import { useState } from "preact/hooks";

import { TitleRow } from "@/components/shared/list-parts";
import { ACCENT_ACTION, Message } from "@/components/shared/message";
import {
  EMPTY_LIST,
  SECONDARY,
  TEXT,
  TRIMMED,
} from "@/components/shared/styles";
import { useNow } from "@/hooks/use-now";
import type { CardOf } from "@/model/types";
import { clsx } from "@/utils";
import { shiftText } from "./model";
import { WorldClockDaylight } from "./world-clock-daylight";
import { WorldClockDials } from "./world-clock-dials";
import { WorldClockMap } from "./world-clock-map";

interface Props {
  card: CardOf<"world-clock">;
  /** Opens the card's settings. */
  onEdit: () => void;
}

export function WorldClock({ card: { data, style }, onEdit }: Props) {
  const { look, cities, showTitle } = data;
  // Only the dials have a hand for the seconds.
  const now = useNow(look === "dials").getTime();
  /** Minutes from now to the time the "daylight" look shows. */
  const [shift, setShift] = useState(0);
  return (
    <div class={clsx("flex size-full flex-col gap-[var(--gy,1.07em)]", TEXT)}>
      {showTitle && (
        // Short cards leave the room to the cities.
        <TitleRow icon="globe" class="[@container(height<150px)]:hidden">
          <span class={clsx("flex-1", TRIMMED)}>World clock</span>
          {look === "daylight" && cities.length > 0 && (
            <span class={clsx("font-normal", SECONDARY, TRIMMED)}>
              {shiftText(shift)}
            </span>
          )}
        </TitleRow>
      )}
      {!cities.length ? (
        <div class={EMPTY_LIST}>
          <Message
            icon="globe"
            title="No cities yet"
            text="Add one to see its time."
            keepButton
          >
            <button type="button" class={ACCENT_ACTION} onClick={onEdit}>
              Add city
            </button>
          </Message>
        </div>
      ) : look === "daylight" ? (
        <WorldClockDaylight
          cities={cities}
          now={now}
          style={style}
          shift={shift}
          onShift={setShift}
        />
      ) : look === "map" ? (
        <WorldClockMap cities={cities} now={now} style={style} />
      ) : (
        <WorldClockDials cities={cities} now={now} style={style} />
      )}
    </div>
  );
}
