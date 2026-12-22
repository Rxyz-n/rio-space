import type { ComponentChildren } from "preact";

import { IconButton } from "@/components/ui/icon-button";

interface Props {
  /** What the item is, in the labels: "fill", "site". */
  name: string;
  /** The item's type picker or its name, pushed to the left. */
  children: ComponentChildren;
  /** For items shown one after another: "Show site earlier" rather than "Move site up". */
  inTurn?: boolean;
  isFirst: boolean;
  isLast: boolean;
  onUp: () => void;
  onDown: () => void;
  visible?: boolean;
  /** Without it, the item has no button to hide it. */
  onToggle?: () => void;
  onRemove: () => void;
}

/** The top row of an item in a list: what it is, then move, hide and delete. */
export const ItemHeader = ({
  name,
  children,
  inTurn,
  isFirst,
  isLast,
  onUp,
  onDown,
  visible,
  onToggle,
  onRemove,
}: Props) => (
  <div class="flex items-center">
    {children}
    <IconButton
      icon="up"
      label={inTurn ? `Show ${name} earlier` : `Move ${name} up`}
      disabled={isFirst}
      onClick={onUp}
    />
    <IconButton
      icon="down"
      label={inTurn ? `Show ${name} later` : `Move ${name} down`}
      disabled={isLast}
      onClick={onDown}
    />
    {onToggle && (
      <IconButton
        icon={visible ? "eye" : "eyeOff"}
        label={`${visible ? "Hide" : "Show"} ${name}`}
        onClick={onToggle}
      />
    )}
    <IconButton icon="minus" label={`Delete ${name}`} onClick={onRemove} />
  </div>
);
