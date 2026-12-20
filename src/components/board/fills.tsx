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

function FillLayer({ fill }: { fill: Fill }) {
  const url = useImage(fill.type === "image" ? fill.image : "");
  return (
    <div
      class="pointer-events-none absolute inset-0"
      style={fillCss(fill, url)}
    />
  );
}
