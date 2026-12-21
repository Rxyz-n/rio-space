import type { Bordered, Style } from "@/model/types";
import { ImageBorder } from "./image-border";
import { RgbBar, RgbGlow, RgbRing } from "./rgb-border";

interface Props {
  border: Style["border"];
}

/** The frame's border, along the edges of the window. Goes over the background and under the cards, whose area keeps inside it. */
export function FrameBorder({ border }: Props) {
  if (!border.width) return null;
  const look: Bordered = {
    border,
    radius: [0, 0, 0, 0],
    corner: "round",
    opacity: 100,
  };
  const lights = border.look === "rgb" || border.look === "bar";
  return (
    <div class="pointer-events-none absolute inset-0">
      {lights && border.glow > 0 && <RgbGlow card={look} />}
      {border.look === "solid" && (
        <div
          class="absolute inset-0"
          style={{ border: `${border.width}px solid ${border.color}` }}
        />
      )}
      {border.look === "rgb" && <RgbRing card={look} />}
      {border.look === "bar" && <RgbBar border={border} />}
      {border.look === "image" && <ImageBorder card={look} />}
    </div>
  );
}
