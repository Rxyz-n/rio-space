import type { IconName } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import type { Align } from "@/model/types";

const ALIGNS: [Align, IconName, string][] = [
  ["start", "textLeft", "Align left"],
  ["center", "textCenter", "Align center"],
  ["end", "textRight", "Align right"],
];
const VALIGNS: [Align, IconName, string][] = [
  ["start", "alignTop", "Align top"],
  ["center", "alignMiddle", "Align middle"],
  ["end", "alignBottom", "Align bottom"],
];

interface Props {
  /** More than one when they are for several parts that differ: then no button is pressed. Missing for a part that can't go left or right by itself. */
  aligns?: Align[];
  /** Missing for a part that can't go up or down by itself. */
  valigns?: Align[];
  onChange: (patch: { align: Align } | { valign: Align }) => void;
}

/** Where a text goes in its card: one row of buttons, for both directions. */
export const AlignButtons = ({ aligns, valigns, onChange }: Props) => (
  <div class="flex justify-between">
    {aligns && (
      <div class="flex">
        {ALIGNS.map(([align, icon, label]) => (
          <IconButton
            key={align}
            icon={icon}
            label={label}
            pressed={aligns.length === 1 && aligns[0] === align}
            onClick={() => onChange({ align })}
          />
        ))}
      </div>
    )}
    {valigns && (
      <div class="flex">
        {VALIGNS.map(([valign, icon, label]) => (
          <IconButton
            key={valign}
            icon={icon}
            label={label}
            pressed={valigns.length === 1 && valigns[0] === valign}
            onClick={() => onChange({ valign })}
          />
        ))}
      </div>
    )}
  </div>
);
