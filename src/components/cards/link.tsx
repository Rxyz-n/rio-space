import { useState } from "preact/hooks";

import type { Align, CardData } from "@/model/types";
import { faviconUrl } from "@/services/platform";
import { clsx, isImageUrl, safeUrl } from "@/utils";

function linkTitle(data: CardData["link"]) {
  if (data.title) return data.title;
  const url = safeUrl(data.url);
  return url
    ? new URL(url).hostname.replace(/^www\./, "") || url
    : "No address";
}

/** Picture of a shortcut: its own, or the website's icon. "" when it shows text or an emoji. */
export function linkImage(data: CardData["link"]) {
  const custom = data.icon.trim();
  if (custom) return isImageUrl(custom) ? custom : "";
  return faviconUrl(safeUrl(data.url));
}

/** The whole card is clickable, padding included. */
const WHOLE_CARD =
  "after:absolute after:inset-[calc(-1*var(--pt))_calc(-1*var(--pr))_calc(-1*var(--pb))_calc(-1*var(--pl))]";

interface Props {
  data: CardData["link"];
  valign: Align;
}

export function Link({ data, valign }: Props) {
  const url = safeUrl(data.url);
  const title = linkTitle(data);
  const custom = data.icon.trim();
  const image = linkImage(data);
  const [failed, setFailed] = useState("");
  return (
    <a
      class={clsx(
        "flex size-full flex-col justify-center gap-1 text-inherit no-underline [align-items:var(--ax)]",
        WHOLE_CARD,
      )}
      href={url || undefined}
      draggable={false}
      title={title}
      aria-label={title}
    >
      <span
        class={clsx(
          "grid min-h-0 place-items-center self-center text-[length:calc(min(46cqw,46cqh)*var(--ts))] leading-[1.1] whitespace-nowrap",
          data.showTitle && valign !== "center" && "flex-1",
        )}
      >
        {image && image !== failed ? (
          <img
            class="size-[1em] object-contain"
            src={image}
            alt=""
            draggable={false}
            onError={() => setFailed(image)}
          />
        ) : (
          <span class="card-accent">
            {/* Spread, because an emoji can be longer than title[0]. */}
            {(!isImageUrl(custom) && custom) || [...title][0].toUpperCase()}
          </span>
        )}
      </span>
      {data.showTitle && (
        <span
          class={clsx(
            "max-w-full flex-none overflow-x-clip text-ellipsis whitespace-nowrap text-[length:calc(15px*var(--ts))] leading-[calc(1.3*var(--lh))]",
            valign === "start" && "-order-1",
          )}
        >
          {title}
        </span>
      )}
    </a>
  );
}
