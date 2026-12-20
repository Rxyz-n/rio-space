import { SEARCH_PLACEHOLDER } from "@/model/constants";
import type { CardOf } from "@/model/types";
import { search } from "@/services/platform";
import { clsx } from "@/utils";
import { SearchLogo } from "./search-logo";
import { TRIM } from "./styles";

interface Props {
  card: CardOf<"search">;
}

export function Search({ card }: Props) {
  const { data } = card;
  const { gapX, text } = card.style;
  const onSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    const query = new FormData(e.currentTarget as HTMLFormElement)
      .get("q")
      ?.toString()
      .trim();
    if (query) search(query);
  };
  return (
    <form
      class="flex w-full items-center gap-[0.5em] text-[length:calc(clamp(13px,34cqh,32px)*var(--ts))] leading-[calc(1.3*var(--lh))]"
      style={{ columnGap: gapX === null ? undefined : `${gapX}px` }}
      onSubmit={onSubmit}
    >
      <SearchLogo icon={data.icon} class="card-accent size-[1.2em] flex-none" />
      <div
        class={clsx(
          "min-w-0 flex-1",
          text.trim && "grid grid-cols-1 items-baseline",
        )}
      >
        {/* As tall as a capital: trimming has no effect on an input. The input is on the same line, and takes no height of its own. */}
        {text.trim && (
          <span
            class={clsx("invisible col-start-1 row-start-1 w-0", TRIM)}
            aria-hidden="true"
          >
            H
          </span>
        )}
        <input
          class={clsx(
            "block w-full border-0 bg-transparent p-0 outline-none [text-align:inherit] placeholder:text-inherit placeholder:opacity-70 [&::-webkit-search-cancel-button]:appearance-none",
            text.trim && "col-start-1 row-start-1 -my-[2em]",
          )}
          type="search"
          name="q"
          aria-label="Search"
          placeholder={data.placeholder || SEARCH_PLACEHOLDER}
          autocomplete="off"
          spellcheck={false}
        />
      </div>
    </form>
  );
}
