import { useFrame } from "@/hooks/use-frame";
import type { Bordered } from "@/model/types";
import { frameCss, tintCss } from "@/utils/style";

interface Props {
  card: Bordered;
  /** Keeps the corners as they are in the file, instead of rounding them like the card. */
  asDrawn?: boolean;
}

/** A picture of a frame around a card. Goes after the card's box, whose rounded corners would cut it. */
export function ImageBorder({ card, asDrawn }: Props) {
  const { url, border } = useFrame(card.border, asDrawn ? null : card.radius);
  const shown = { ...card, border };
  const tint = tintCss(shown, url);
  return (
    <div
      class="pointer-events-none absolute"
      style={{ inset: `${-border.outset}px` }}
    >
      <div
        class="pointer-events-none absolute inset-0"
        style={frameCss(shown, url)}
      />
      {tint && (
        <div class="pointer-events-none absolute inset-0" style={tint} />
      )}
    </div>
  );
}
