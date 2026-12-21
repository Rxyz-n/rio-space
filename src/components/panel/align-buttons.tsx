import type { IconName } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import type { Align } from "@/model/types";

const ALIGNS: ["x" | "y", Align, IconName, string][][] = [
  [
    ["x", "start", "alignLeft", "Align left"],
    ["x", "center", "alignCenter", "Align center"],
    ["x", "end", "alignRight", "Align right"],
  ],
  [
    ["y", "start", "alignTop", "Align top"],
    ["y", "center", "alignMiddle", "Align middle"],
    ["y", "end", "alignBottom", "Align bottom"],
  ],
];

interface Props {
  disabled?: boolean;
  onAlign: (axis: "x" | "y", to: Align) => void;
}

/** Two groups of three: left, center, right, then top, middle, bottom. */
export const AlignButtons = ({ disabled, onAlign }: Props) =>
  ALIGNS.map((group) => (
    <div key={group[0][0]} class="flex">
      {group.map(([axis, to, icon, label]) => (
        <IconButton
          key={to}
          icon={icon}
          label={label}
          disabled={disabled}
          onClick={() => onAlign(axis, to)}
        />
      ))}
    </div>
  ));
