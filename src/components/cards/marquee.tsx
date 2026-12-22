import { useSize } from "@/hooks/use-size";
import { MARQUEE_FONT, MARQUEE_LINE, newPhrase } from "@/model/constants";
import type { CardOf } from "@/model/types";
import { clsx } from "@/utils";
import { slantedBand } from "@/utils/slant";
import { SECONDARY, TRIMMED, WHOLE_CARD } from "./styles";

interface Props {
  card: CardOf<"marquee">;
}

/** A band of words running round and round, across the card or slanted from corner to corner. The card's fills, border and shadow follow a slanted band: see CardSlot. */
export function Marquee({ card }: Props) {
  const { separator, speed, direction, slant } = card.data;
  const shown = card.data.phrases.filter((phrase) => phrase.text.trim());
  const phrases = shown.length
    ? shown
    : [newPhrase("hint", "Write your words in Content")];
  const box = useSize();
  const strip = useSize();
  const round = useSize();
  const band = box.size
    ? slantedBand(slant, card.style, box.size.w, box.size.h)
    : null;
  // Rounds of words to fill the strip; shown twice, as the animation moves by half.
  const count =
    strip.size && round.size?.w
      ? Math.max(1, Math.ceil(strip.size.w / round.size.w))
      : 1;
  // From the speed, so it stays the same however long the words are.
  const time = round.size?.w ? (count * round.size.w) / speed : 0;
  return (
    <div
      ref={box.ref}
      class={clsx(
        WHOLE_CARD,
        "flex flex-col [justify-content:var(--ay)] pt-[var(--pt)] pb-[var(--pb)]",
      )}
    >
      <div
        ref={strip.ref}
        class={clsx(
          // Only at the ends: above and below, a trimmed line keeps its accents and tails.
          "overflow-x-clip whitespace-nowrap",
          // Its own padding, across the band.
          !!band &&
            "absolute top-1/2 left-1/2 flex flex-col justify-center pt-[var(--pt)] pb-[var(--pb)]",
        )}
        style={{
          fontSize: `calc(${MARQUEE_FONT}px * var(--ts))`,
          lineHeight: `calc(${MARQUEE_LINE} * var(--lh))`,
          // Through the card's center, past the ends that are cut straight up and down.
          ...(band &&
            box.size && {
              width: `${Math.hypot(box.size.w, box.size.h - band.end) + 2 * band.end}px`,
              height: `${band.across}px`,
              transform: `translate(-50%, -50%) rotate(${band.angle}deg)`,
            }),
        }}
      >
        <div
          class={clsx(
            "flex w-max",
            time > 0 && "marquee",
            direction === "right" && "reverse",
          )}
          style={{ "--time": `${time}s` }}
        >
          {Array.from({ length: count * 2 }, (_, i) => (
            <div
              key={i}
              ref={i === 0 ? round.ref : undefined}
              class={clsx("flex flex-none", !shown.length && "opacity-60")}
              aria-hidden={i > 0 || undefined}
            >
              {phrases.map((phrase) => (
                <span key={phrase.id} class={TRIMMED}>
                  <span
                    // Otherwise the card's, as set by cardCss.
                    style={{
                      color: phrase.color || undefined,
                      WebkitTextStrokeWidth:
                        phrase.outline > 0
                          ? `${phrase.outline * 2}px`
                          : undefined,
                      WebkitTextStrokeColor: phrase.outlineColor || undefined,
                    }}
                  >
                    {phrase.text.trim()}
                  </span>
                  {/* Without a separator, its room alone keeps the phrases apart. */}
                  <span class={clsx(SECONDARY, "px-[0.4em]")}>{separator}</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
