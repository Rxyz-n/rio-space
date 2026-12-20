import { Select } from "@/components/ui/select";
import { useFonts } from "@/hooks/use-fonts";
import { LED_FONT } from "@/model/constants";

const FONTS = [
  "Segoe UI",
  "Arial",
  "Verdana",
  "Georgia",
  "Times New Roman",
  "Consolas",
  "Comic Sans MS",
  "Impact",
  "Literata",
  "Chakra Petch",
  LED_FONT,
];
const WEIGHTS: Record<string, string> = {
  100: "Thin",
  200: "Extra light",
  300: "Light",
  400: "Regular",
  500: "Medium",
  600: "Semibold",
  700: "Bold",
  800: "Extra bold",
  900: "Black",
};

interface Props {
  /** More than one when they are for several parts that differ. */
  fonts: string[];
  weights: number[];
  onChange: (patch: { font: string } | { weight: number }) => void;
}

/** The font and its weight, side by side in a FieldGrid. */
export function FontFields({ fonts, weights, onChange }: Props) {
  const [font] = fonts;
  const installed = useFonts().filter((f) => !FONTS.includes(f));
  const known = [...FONTS, ...installed];
  // A layout can come with a font that isn't on this computer.
  const suggested = known.includes(font) ? FONTS : [font, ...FONTS];
  return (
    <>
      <Select
        label="Font"
        value={font}
        mixed={fonts.length > 1}
        options={Object.fromEntries(
          [...suggested, ...installed].map((f) => [f, f]),
        )}
        groups={
          installed.length
            ? { Suggested: suggested, "On this computer": installed }
            : undefined
        }
        onChange={(next) => onChange({ font: next })}
      />
      <Select
        label="Font weight"
        value={String(Math.round(weights[0] / 100) * 100)}
        mixed={weights.length > 1}
        options={WEIGHTS}
        onChange={(next) => onChange({ weight: Number(next) })}
      />
    </>
  );
}
