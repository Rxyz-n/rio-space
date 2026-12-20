import type { ComponentChildren } from "preact";
import { createContext } from "preact";
import { useContext } from "preact/hooks";

import type { PartId } from "@/model/parts";
import { clsx } from "@/utils";

/** The parts of a card that have an outline: the one being edited, and the one a click would pick. */
export const PartMarks = createContext<{
  picked: PartId | null;
  hovered: PartId | null;
}>({ picked: null, hovered: null });

interface Props {
  id: PartId;
  opacity: number;
  /** "start", "end": only above the first line, or below the last one. */
  trim: boolean | "start" | "end";
  /** In a line of text with other parts. */
  inline?: boolean;
  class?: string;
  style: Record<string, string | number>;
  children: ComponentChildren;
}

/** A part of a widget that can be changed on its own. Found by its `data-part` when the card is clicked: see hooks/use-hovered-part.ts. */
export function Part({
  id,
  opacity,
  trim,
  inline,
  class: look,
  style,
  children,
}: Props) {
  const { picked, hovered } = useContext(PartMarks);
  const Tag = inline ? "span" : "div";
  return (
    <Tag
      data-part={id}
      class={clsx(
        look,
        // Chrome 133+; older versions keep the room.
        trim === true && "[text-box:trim-both_cap_alphabetic]",
        trim === "start" && "[text-box:trim-start_cap_alphabetic]",
        trim === "end" && "[text-box:trim-end_cap_alphabetic]",
        (picked === id || hovered === id) &&
          "outline-2 outline-offset-2 outline-accent",
        picked !== id && hovered === id && "outline-dashed",
      )}
      style={style}
    >
      {/* Apart from the outline, which has to stay visible on a faint part. */}
      <Tag style={{ opacity: opacity / 100 }}>{children}</Tag>
    </Tag>
  );
}
