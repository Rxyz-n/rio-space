import { useRef, useState } from "preact/hooks";

import { CardPreview } from "@/components/board/card-preview";
import { Dialog } from "@/components/ui/dialog";
import { LABEL_LOOKS } from "@/model/constants";
import { withPalette } from "@/model/palette";
import { createCard } from "@/model/templates";
import type { Card, Doc, LabelLook } from "@/model/types";
import { setLabel } from "@/store/actions";

/** Size of the card each look is shown on, px, at the normal text size, and how much smaller it is drawn. */
const SIZE = { w: 290, h: 100 };
const SCALE = 0.63;

interface Props {
  doc: Doc;
  card: Card;
}

/** Field with the look of a card's label; opens a dialog that shows each look on this card. */
export function LabelLookField({ doc, card }: Props) {
  const [picking, setPicking] = useState(false);
  // Not drawn until it is needed, then kept, or the cards would be gone while it fades out.
  const opened = useRef(false);
  if (picking) opened.current = true;
  const { look } = card.label;
  return (
    <>
      <button
        type="button"
        class="field flex h-7 min-w-0 cursor-pointer items-center rounded-md border border-solid border-line bg-line/30 p-0 text-ink hover:bg-line/50 active:bg-line focus-ring"
        aria-haspopup="dialog"
        title="Choose how the label looks"
        onClick={() => setPicking(true)}
      >
        <span class="flex-none px-2 text-dim">Look</span>
        <span class="truncate">{LABEL_LOOKS[look]}</span>
      </button>
      <Dialog
        open={picking}
        title="Choose a label look"
        width="w-160"
        onClose={() => setPicking(false)}
      >
        <div class="-mx-1 grid grid-cols-2 p-1 sm:grid-cols-3">
          {opened.current &&
            (Object.keys(LABEL_LOOKS) as LabelLook[]).map((l) => (
              <button
                key={l}
                type="button"
                class="min-w-0 cursor-pointer rounded-lg border-0 bg-transparent p-1.5 text-start transition-colors hover:bg-field active:bg-line aria-pressed:bg-field aria-pressed:text-accent motion-reduce:transition-none focus-ring"
                aria-pressed={l === look}
                onClick={() => {
                  setPicking(false);
                  if (l !== look) setLabel(card.id, { look: l });
                }}
              >
                <Preview doc={doc} card={card} look={l} />
                <span class="block truncate px-1 pt-1.5 font-semibold">
                  {LABEL_LOOKS[l]}
                </span>
              </button>
            ))}
        </div>
      </Dialog>
    </>
  );
}

interface PreviewProps extends Props {
  look: LabelLook;
}

/** The top of this card with another look of its label. */
function Preview({ doc, card, look }: PreviewProps) {
  // Larger text gets a larger card, drawn smaller: the words take the same room.
  const size = card.style.text.size / 100;
  const sample = {
    ...createCard("empty", {
      x: 0,
      y: 0,
      w: SIZE.w * size,
      h: SIZE.h * size,
    }),
    style: withPalette(card.style, doc.palette),
    label: { ...card.label, look },
  };
  return (
    <CardPreview doc={doc} card={sample} scale={SCALE / size} height="h-20" />
  );
}
