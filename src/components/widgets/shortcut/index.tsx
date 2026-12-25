import { useState } from "preact/hooks";

import { ScrollList } from "@/components/shared/list-parts";
import { ACCENT_ACTION, Message } from "@/components/shared/message";
import { SiteIcon, siteHost, siteTitle } from "@/components/shared/site-icon";
import {
  ONE_LINE,
  SECONDARY,
  TEXT,
  TRIM,
  TRIM_END,
  TRIM_START,
} from "@/components/shared/styles";
import { Icon } from "@/components/ui/icon";
import { useSize } from "@/hooks/use-size";
import type { CardData, CardOf, Style } from "@/model/types";
import { clsx, safeUrl } from "@/utils";
import { NameTip } from "./name-tip";
import { sitesLayout } from "./sites";

/** The whole card is clickable, padding included. */
const WHOLE_CARD =
  "after:absolute after:inset-[calc(-1*var(--pt))_calc(-1*var(--pr))_calc(-1*var(--pb))_calc(-1*var(--pl))]";
/** The icon comes up a little while the pointer is on the card, and goes down when pressed. */
const LIFT =
  "motion-safe:transition-[translate,scale] motion-safe:duration-150 motion-safe:ease-out motion-safe:group-hover:-translate-y-[0.04em] motion-safe:group-hover:scale-106 motion-safe:group-active:translate-y-0 motion-safe:group-active:scale-94";
/** One site among several: a key to press, all of it. */
const KEY =
  "flex size-full min-w-0 items-center bg-(--card-accent)/(--faint) text-inherit no-underline hover:bg-(--card-accent)/(--soft) active:bg-(--card-accent)/(--hover) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current";

interface Props {
  card: CardOf<"shortcut">;
  /** Opens the card's settings. */
  onEdit: () => void;
}

/** One site fills the card; several are keys, laid out by the card's look. */
export function Shortcut({ card: { data, style }, onEdit }: Props) {
  if (data.sites.length > 1)
    return data.look === "list" ? (
      <List data={data} />
    ) : (
      <Grid data={data} style={style} />
    );
  if (data.sites[0].url) return <One data={data} style={style} />;
  return (
    <Message
      icon="link"
      title="No website yet"
      text="Add an address to open it from here."
      keepButton
    >
      <button type="button" class={ACCENT_ACTION} onClick={onEdit}>
        Add website
      </button>
    </Message>
  );
}

interface LookProps {
  data: CardData["shortcut"];
  /** The card's look. */
  style: Style;
}

/** The logo above the name and the address, at both ends of the card until it has a gap. Side by side in a low card, only the logo and the name in a narrow one. */
function One({ data, style: { gapY, text } }: LookProps) {
  const { ref, size } = useSize();
  const [site] = data.sites;
  const title = siteTitle(site);
  const host = siteHost(site);
  const { w, h } = size ?? { w: 0, h: 0 };
  const shape = w < 130 ? "narrow" : h < 120 ? "low" : "tall";
  const named = data.showTitle && (shape !== "narrow" || h >= 56);
  const address =
    named &&
    host !== title &&
    (shape === "tall" || (shape === "low" && h >= 40));
  const icon = !named
    ? Math.min(w, h) * 0.6
    : shape === "low"
      ? Math.min(h * 0.75, 56)
      : Math.min(w, h) * (shape === "tall" ? 0.33 : 0.46);
  return (
    <div ref={ref} class="size-full">
      {size && (
        <a
          class={clsx(
            "group flex size-full text-inherit no-underline",
            !named
              ? "flex-col items-center [justify-content:var(--ay)]"
              : shape === "low"
                ? "gap-[var(--gx,12px)] [align-items:var(--ay)] [justify-content:var(--ax)]"
                : shape === "narrow"
                  ? "flex-col items-center gap-[var(--gy,4px)] text-center [justify-content:var(--ay)]"
                  : clsx(
                      "flex-col gap-[var(--gy,8px)] [align-items:var(--ax)]",
                      gapY === null
                        ? "justify-between"
                        : "[justify-content:var(--ay)]",
                    ),
            WHOLE_CARD,
          )}
          href={safeUrl(site.url) || undefined}
          draggable={false}
          title={title}
          aria-label={title}
        >
          <span
            class={clsx(
              "flex-none leading-none whitespace-nowrap [--mark:1em]",
              LIFT,
            )}
            style={{ fontSize: `${icon * (text.size / 100)}px` }}
          >
            <SiteIcon site={site} color={data.color} />
          </span>
          {named && (
            <span class="max-w-full min-w-0 leading-[calc(1.3*var(--lh))]">
              <span
                class={clsx(
                  "block",
                  shape === "tall"
                    ? "text-[length:calc(clamp(18px,9cqw,30px)*var(--ts))]"
                    : shape === "low"
                      ? "text-[length:calc(15px*var(--ts))]"
                      : "text-[length:calc(13px*var(--ts))]",
                  ONE_LINE,
                  text.trim && (address ? TRIM_START : TRIM),
                )}
                style={{ fontWeight: Math.max(600, text.weight) }}
              >
                {title}
              </span>
              {address && (
                <span
                  class={clsx(
                    "block text-[length:calc(13px*var(--ts))]",
                    SECONDARY,
                    ONE_LINE,
                    text.trim && TRIM_END,
                  )}
                >
                  {host}
                </span>
              )}
            </span>
          )}
          {named && shape === "tall" && (
            <span
              class={clsx(
                "absolute top-0 text-(--secondary) group-hover:text-(--card-accent) [&>svg]:size-[calc(20px*var(--ts))]",
                text.align === "end" ? "left-0" : "right-0",
              )}
            >
              <Icon name="open" />
            </span>
          )}
        </a>
      )}
    </div>
  );
}

/** Size of the names in a grid, and the room above them, px. */
const NAME = 13;
const ABOVE_NAME = 5;

/** Keys that share the whole card. */
function Grid({ data, style }: LookProps) {
  const { gapX, gapY, text } = style;
  const { ref, size } = useSize();
  /** The site whose name shows, when the names have no room. */
  const [tip, setTip] = useState<{ id: string; icon: HTMLElement } | null>(
    null,
  );
  const scale = text.size / 100;
  // Trimmed, a name is as tall as its capitals.
  const line = text.trim ? 0.75 : (1.3 * text.lineHeight) / 100;
  // With less padding than this, the scrollbar takes its room from the keys.
  const taken = Math.max(0, 10 - style.padding[1]);
  const layout =
    size &&
    sitesLayout(
      data.sites.length,
      { W: size.w - taken, H: size.h, gapX, gapY },
      data.showTitle ? NAME * scale * line + ABOVE_NAME : 0,
      scale,
    );
  return (
    <div ref={ref} class="size-full">
      {layout && (
        <ScrollList
          class="grid h-full"
          style={{
            gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`,
            gridAutoRows: `minmax(${layout.row}px, 1fr)`,
            gap: `${layout.gapY}px ${layout.gapX}px`,
          }}
        >
          {data.sites.map((site) => {
            const title = siteTitle(site);
            const show = (e: { currentTarget: HTMLElement }) =>
              setTip({ id: site.id, icon: e.currentTarget });
            const hide = () => setTip(null);
            return (
              <li key={site.id} class="min-h-0 min-w-0">
                <a
                  class={clsx(
                    KEY,
                    "flex-col justify-center rounded-[10px] px-[3px]",
                  )}
                  style={{ gap: `${ABOVE_NAME}px` }}
                  href={safeUrl(site.url) || undefined}
                  draggable={false}
                  title={layout.names ? title : undefined}
                  aria-label={title}
                  {...(!layout.names && {
                    onPointerEnter: show,
                    onPointerLeave: hide,
                    onFocus: show,
                    onBlur: hide,
                  })}
                >
                  <span
                    class="flex-none leading-none"
                    style={{ fontSize: `${layout.icon}px` }}
                  >
                    <SiteIcon site={site} color={data.color} among />
                  </span>
                  {layout.names && (
                    <span
                      class={clsx(
                        "max-w-full flex-none leading-[calc(1.3*var(--lh))]",
                        ONE_LINE,
                        text.trim && TRIM,
                      )}
                      style={{ fontSize: `${NAME * scale}px` }}
                    >
                      {title}
                    </span>
                  )}
                </a>
                {tip?.id === site.id && !layout.names && (
                  <NameTip
                    name={title}
                    icon={tip.icon}
                    beside={layout.cols === 1}
                  />
                )}
              </li>
            );
          })}
        </ScrollList>
      )}
    </div>
  );
}

/** Keys in rows, which share the height of the card up to a limit. Wide cards have two columns, the narrowest only the icons. */
const List = ({ data }: { data: LookProps["data"] }) => (
  // A container of its own, so that sizes in em follow the card's text size.
  <div class={clsx("size-full [container-type:size]", TEXT)}>
    <ScrollList class="grid h-full auto-rows-[minmax(2.2em,3.4em)] grid-cols-[minmax(0,1fr)] [align-content:safe_var(--ay)] gap-x-[var(--gx,4px)] gap-y-[var(--gy,4px)] [@container(width>=20em)]:grid-cols-[repeat(2,minmax(0,1fr))]">
      {data.sites.map((site) => {
        const title = siteTitle(site);
        return (
          <li key={site.id} class="min-w-0">
            <a
              class={clsx(
                KEY,
                "gap-[0.7em] rounded-[8px] px-[0.65em] [@container(width<6em)]:justify-center [@container(width<6em)]:px-0",
              )}
              href={safeUrl(site.url) || undefined}
              draggable={false}
              title={title}
              aria-label={title}
            >
              <span class="flex-none text-[1.7em] leading-none">
                <SiteIcon site={site} color={data.color} among />
              </span>
              <span class="min-w-0 truncate [@container(width<6em)]:hidden">
                {title}
              </span>
            </a>
          </li>
        );
      })}
    </ScrollList>
  </div>
);
