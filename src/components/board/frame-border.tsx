import type { Border, Bordered } from "@/model/types";
import { BorderGlow, BorderLayer } from "./border-layer";

interface Props {
  borders: Border[];
}

const layer = (border: Border): Bordered => ({
  border,
  radius: [0, 0, 0, 0],
  opacity: 100,
});

/** The frame's borders, along the edges of the window. Go over the background and under the cards, whose area keeps inside them. */
export function FrameBorder(props: Props) {
  const borders = props.borders.filter((b) => b.visible);
  if (!borders.length) return null;
  return (
    <div class="pointer-events-none absolute inset-0">
      {borders.map(
        (b, i) =>
          b.look === "rgb" &&
          b.glow > 0 && <BorderGlow key={`glow-${i}`} card={layer(b)} />,
      )}
      {borders.map((b, i) => (
        <BorderLayer key={i} card={layer(b)} />
      ))}
    </div>
  );
}
