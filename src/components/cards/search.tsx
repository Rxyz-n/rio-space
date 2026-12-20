import { useState } from "preact/hooks";

import { Icon } from "@/components/ui/icon";
import { SEARCH_PLACEHOLDER, SEARCH_SITES } from "@/model/constants";
import type { CardData } from "@/model/types";
import { faviconUrl, search } from "@/services/platform";

/** Icon of the chosen search engine; "" for the magnifier. */
const searchImage = ({ icon }: CardData["search"]) =>
  icon === "magnifier" ? "" : faviconUrl(SEARCH_SITES[icon]);

interface Props {
  data: CardData["search"];
}

export function Search({ data }: Props) {
  const image = searchImage(data);
  const [failed, setFailed] = useState("");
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
      class="flex w-full items-center gap-[0.5em] text-[length:calc(clamp(13px,34cqh,32px)*var(--ts))] leading-[calc(1.3*var(--lh))]"
      onSubmit={onSubmit}
    >
      {image && image !== failed ? (
        <img
          class="size-[1.2em] flex-none object-contain"
          src={image}
          alt=""
          draggable={false}
          onError={() => setFailed(image)}
        />
      ) : (
        <span class="card-accent grid flex-none [&>svg]:size-[1.2em]">
          <Icon name="search" />
        </span>
      )}
      <input
        class="min-w-0 flex-1 border-0 bg-transparent p-0 outline-none [text-align:inherit] placeholder:text-inherit placeholder:opacity-70 [&::-webkit-search-cancel-button]:appearance-none"
        type="search"
        name="q"
        aria-label="Search"
        placeholder={data.placeholder || SEARCH_PLACEHOLDER}
        autocomplete="off"
        spellcheck={false}
      />
    </form>
  );
}
