import type { Card } from "./types";

/** Whether a widget keeps apart the things it shows by the card's gap. */
export const hasGap = ({ type, data }: Card) =>
  type === "clock"
    ? data.showDate
    : type === "weather"
      ? // The lines of a scene are one block.
        data.look === "forecast"
      : type === "countdown" || type === "search" || type === "system";

/** Whether the text of a widget can be trimmed. */
export const hasTrim = ({ type }: Card) =>
  type === "clock" ||
  type === "countdown" ||
  type === "greeting" ||
  type === "search" ||
  type === "system" ||
  type === "weather";
