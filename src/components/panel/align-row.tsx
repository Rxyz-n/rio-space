import type { IconName } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import type { Align, Style } from "@/model/types";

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
  text: Style["text"];
  onChange: (patch: Partial<Style["text"]>) => void;
}

/** Where in its card the content stands, across and down. */
export const AlignRow = ({ text, onChange }: Props) => (
  <div class="flex justify-between">
    <div class="flex">
      {ALIGNS.map(([align, icon, label]) => (
        <IconButton
          key={align}
          icon={icon}
          label={label}
          pressed={text.align === align}
          onClick={() => onChange({ align })}
        />
      ))}
    </div>
    <div class="flex">
      {VALIGNS.map(([valign, icon, label]) => (
        <IconButton
          key={valign}
          icon={icon}
          label={label}
          pressed={text.valign === valign}
          onClick={() => onChange({ valign })}
        />
      ))}
    </div>
  </div>
);
