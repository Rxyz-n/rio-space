import { useImage } from "@/hooks/use-image";
import type { Bordered } from "@/model/types";
import { frameCss, tintCss } from "@/utils/style";

interface Props {
  card: Bordered;
}

/** A picture of a frame around a card. Goes after the card's box, whose rounded corners would cut it. */
export function ImageBorder({ card }: Props) {
  const url = useImage(card.border.image);
  const tint = tintCss(card, url);
  return (
    <>
      <div
        class="pointer-events-none absolute inset-0"
        style={frameCss(card, url)}
      />
      {tint && (
        <div class="pointer-events-none absolute inset-0" style={tint} />
      )}
    </>
  );
}
