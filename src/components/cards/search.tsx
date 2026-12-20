import { SEARCH_PLACEHOLDER } from "@/model/constants";
import { cardLook, shownParts } from "@/model/parts";
import type { CardOf } from "@/model/types";
import { search } from "@/services/platform";
import { clsx } from "@/utils";
import { partCss } from "@/utils/style";
import { Part } from "./part";
import { SearchLogo } from "./search-logo";

/** Set again on each part, since they can have a text size of their own. */
const TEXT =
  "text-[length:calc(clamp(13px,34cqh,32px)*var(--ts))] leading-[calc(1.3*var(--lh))]";

interface Props {
  card: CardOf<"search">;
}

export function Search({ card }: Props) {
  const { data } = card;
  const { gapX } = card.style;
  const onSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    const text = new FormData(e.currentTarget as HTMLFormElement)
      .get("q")
      ?.toString()
      .trim();
    if (text) search(text);
  };
  return (
    <form
      class={clsx("flex w-full items-center gap-[0.5em]", TEXT)}
      style={{ columnGap: gapX === null ? undefined : `${gapX}px` }}
      onSubmit={onSubmit}
    >
      {shownParts(card).map(({ id, visible, own }) => {
        const { opacity, trim } = { ...cardLook(card, id), ...own };
        const shared = {
          key: id,
          id,
          opacity,
          // Has no effect on an input: see below.
          trim: false,
          // In a row, the alignment is only for the text in its box.
          style: { ...partCss(own), alignSelf: "center" },
        };
        return id === "icon" ? (
          <Part {...shared} class={clsx("card-accent flex-none", TEXT)}>
            <SearchLogo icon={data.icon} class="size-[1.2em]" />
          </Part>
        ) : (
          <Part {...shared} class={clsx("min-w-0 flex-1", TEXT)}>
            <div class={clsx(trim && "grid grid-cols-1 items-baseline")}>
              {/* As tall as a capital. The input is on the same line, and takes no height of its own. */}
              {trim && (
                <span
                  class="invisible col-start-1 row-start-1 w-0 [text-box:trim-both_cap_alphabetic]"
                  aria-hidden="true"
                >
                  H
                </span>
              )}
              <input
                class={clsx(
                  "block w-full border-0 bg-transparent p-0 outline-none [text-align:inherit] placeholder:text-inherit placeholder:opacity-70 [&::-webkit-search-cancel-button]:appearance-none",
                  trim && "col-start-1 row-start-1 -my-[2em]",
                )}
                type="search"
                name="q"
                aria-label="Search"
                placeholder={
                  visible ? data.placeholder || SEARCH_PLACEHOLDER : undefined
                }
                autocomplete="off"
                spellcheck={false}
              />
            </div>
          </Part>
        );
      })}
    </form>
  );
}
