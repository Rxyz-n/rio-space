import type { Card, Doc } from "@/model/types";
import { clsx } from "@/utils";
import { paletteCss } from "@/utils/style";
import { CardSlot } from "./card-slot";
import { Fills } from "./fills";

const noop = () => {};

interface Props {
  doc: Doc;
  /** With its colors taken from the page's, see withPalette. */
  card: Card;
  /** How much smaller it is drawn. */
  scale: number;
  /** Class for the height. */
  height: string;
}

/** A card in the middle of a box with the page's background, to choose from in a dialog. */
export const CardPreview = ({ doc, card, scale, height }: Props) => (
  <div
    class={clsx(
      "relative isolate overflow-clip rounded-md border border-solid border-line",
      height,
    )}
    style={paletteCss(doc.palette)}
    inert
  >
    <Fills fills={doc.frame.fills} />
    <div
      class="absolute top-1/2 left-1/2 -translate-1/2"
      style={{ width: `${card.w}px`, height: `${card.h}px`, scale: `${scale}` }}
    >
      <CardSlot
        card={card}
        rect={card}
        z={0}
        editing={false}
        dragging={false}
        onSelect={noop}
        onDragStart={noop}
        onEdit={noop}
      />
    </div>
  </div>
);
