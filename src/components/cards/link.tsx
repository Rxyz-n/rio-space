import { useState } from "preact/hooks";

import { useSize } from "@/hooks/use-size";
import { sitesLayout } from "@/model/sites";
import type { CardData, CardOf, Style } from "@/model/types";
import { clsx, safeUrl } from "@/utils";
import { ScrollList } from "./list-parts";
import { NameTip } from "./name-tip";
import { SiteIcon, siteTitle } from "./site-icon";
import { ONE_LINE, TRIM } from "./styles";

/** The whole card is clickable, padding included. */
const WHOLE_CARD =
  "after:absolute after:inset-[calc(-1*var(--pt))_calc(-1*var(--pr))_calc(-1*var(--pb))_calc(-1*var(--pl))]";
/** The icon of the link under the pointer comes up a little, and goes down when pressed. The link needs the class "group". */
const LIFT =
  "motion-safe:transition-[translate,scale] motion-safe:duration-150 motion-safe:ease-out motion-safe:group-hover:-translate-y-[0.04em] motion-safe:group-hover:scale-106 motion-safe:group-active:translate-y-0 motion-safe:group-active:scale-94";
/** Once the card has a gap: logos without a tile lose the room around them, which would add to it. */
const FILL = "[--mark:1em]";
const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-current";

interface Props {
  card: CardOf<"link">;
}

/** One site fills the card; several are laid out by the card's look. */
export function Link({ card: { data, style } }: Props) {
  if (data.sites.length === 1) return <One data={data} style={style} />;
  if (data.look === "list") return <List data={data} style={style} />;
  return <Icons data={data} style={style} />;
}

interface LookProps {
  data: CardData["link"];
  /** The card's look. */
  style: Style;
}

function One({ data, style }: LookProps) {
  const { valign, trim } = style.text;
  /** The icon and the title are kept together by the card's gap. */
  const together = data.showTitle && style.gapY !== null;
  const [site] = data.sites;
  const title = siteTitle(site);
  return (
    <a
      class={clsx(
        "group flex size-full flex-col gap-[var(--gy,4px)] text-inherit no-underline [align-items:var(--ax)]",
        together ? "[justify-content:var(--ay)]" : "justify-center",
        WHOLE_CARD,
      )}
      href={safeUrl(site.url) || undefined}
      draggable={false}
      title={title}
      aria-label={title}
    >
      <span
        class={clsx(
          "grid min-h-0 place-items-center self-center text-[length:calc(min(46cqw,46cqh)*var(--ts))] leading-[1.1] whitespace-nowrap",
          LIFT,
          data.showTitle && !together && valign !== "center" && "flex-1",
        )}
      >
        <SiteIcon site={site} color={data.color} />
      </span>
      {data.showTitle && (
        <span
          class={clsx(
            "max-w-full flex-none text-[length:calc(15px*var(--ts))] leading-[calc(1.3*var(--lh))]",
            ONE_LINE,
            trim && TRIM,
            valign === "start" && "-order-1",
          )}
        >
          {title}
        </span>
      )}
    </a>
  );
}

/** Size of the names in a grid, and the room above them, px. */
const NAME = 13;
const ABOVE_NAME = 6;

/** Centered until the card has a gap; then kept together by it, and placed by the card's alignment. */
function Icons({ data, style }: LookProps) {
  const { gapX, gapY, text } = style;
  const { ref, size } = useSize();
  /** The site whose name shows, when the names have no room. */
  const [tip, setTip] = useState<{ id: string; icon: HTMLElement } | null>(
    null,
  );
  const scale = text.size / 100;
  // Trimmed, a name is as tall as its capitals.
  const line = text.trim ? 0.75 : (1.3 * text.lineHeight) / 100;
  // With less padding than this, the scrollbar takes its room from the icons.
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
          class={clsx(
            "grid h-[calc(100%+2*var(--in))]",
            gapX === null
              ? "[justify-content:safe_center]"
              : "[justify-content:safe_var(--ax)]",
            gapY === null
              ? "[align-content:safe_center]"
              : "[align-content:safe_var(--ay)]",
            (gapX !== null || gapY !== null) && FILL,
          )}
          style={{
            // Room for the focus outline and a raised icon, which the list would cut off.
            "--in": `${Math.max(4, Math.ceil(layout.icon * 0.07))}px`,
            gridTemplateColumns: `repeat(${layout.cols}, ${
              gapX === null ? "minmax(0, 1fr)" : `${layout.cell}px`
            })`,
            gap: `${layout.gapY}px ${layout.gapX}px`,
          }}
        >
          {data.sites.map((site) => {
            const title = siteTitle(site);
            const show = (e: { currentTarget: HTMLElement }) =>
              setTip({ id: site.id, icon: e.currentTarget });
            const hide = () => setTip(null);
            return (
              <li key={site.id} class="flex min-w-0 justify-center">
                <a
                  class={clsx(
                    "group flex min-w-0 flex-col items-center rounded-[4px] text-inherit no-underline",
                    FOCUS,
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
                    class={clsx("leading-none", LIFT)}
                    style={{ fontSize: `${layout.icon}px` }}
                  >
                    <SiteIcon site={site} color={data.color} among />
                  </span>
                  {layout.names && (
                    <span
                      class={clsx(
                        "max-w-full leading-[calc(1.3*var(--lh))]",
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

/** Icons with their names in rows. Wide cards have two columns, the narrowest only the icons. A gap that was typed is kept between the icons, so the rows lose their padding. */
const List = ({ data, style: { gapX, gapY } }: LookProps) => (
  // A container of its own, so that sizes in em follow the card's text size.
  <div class="size-full text-[length:calc(15px*var(--ts))] leading-[calc(1.35*var(--lh))] [container-type:size]">
    <ScrollList
      class={clsx(
        "grid h-full grid-cols-[minmax(0,1fr)] content-start gap-x-[var(--gx,0.8em)] gap-y-[var(--gy,0.15em)] [@container(width>=20em)]:grid-cols-[repeat(2,minmax(0,1fr))]",
        (gapX !== null || gapY !== null) && FILL,
      )}
    >
      {data.sites.map((site) => {
        const title = siteTitle(site);
        return (
          <li key={site.id} class="min-w-0">
            <a
              class={clsx(
                "flex items-center gap-[0.7em] rounded-[0.5em] text-inherit no-underline hover:bg-current/10 active:bg-current/20 focus-visible:-outline-offset-2 [@container(width<6em)]:justify-center",
                gapX === null && "px-[0.35em]",
                // No taller than the icon, whatever the line height.
                gapY === null
                  ? "py-[0.35em]"
                  : "leading-[min(1.7em,calc(1.35em*var(--lh)))]",
                FOCUS,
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
