import { useImage } from "@/hooks/use-image";
import type { Fill } from "@/model/types";
import { fillCss } from "@/utils/style";

interface Props {
  fills: Fill[];
}

export function Fills({ fills }: Props) {
  return (
    <>{fills.map((f, i) => f.visible && <FillLayer key={i} fill={f} />)}</>
  );
}

interface FillLayerProps {
  fill: Fill;
}

function FillLayer({ fill }: FillLayerProps) {
  const url = useImage(fill.type === "image" ? fill.image : "");
  return (
    <div
      class="pointer-events-none absolute inset-0"
      style={fillCss(fill, url)}
    />
  );
}
