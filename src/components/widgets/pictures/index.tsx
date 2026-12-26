import type { ComponentChildren, TargetedKeyboardEvent } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

import { ACTION, CardIconButton, Message } from "@/components/shared/message";
import { SECONDARY } from "@/components/shared/styles";
import { FileInput } from "@/components/ui/file-input";
import { Icon } from "@/components/ui/icon";
import { useAddImages } from "@/hooks/use-add-images";
import { useEditedPicture } from "@/hooks/use-edited-picture";
import { useNow } from "@/hooks/use-now";
import { useOpened } from "@/hooks/use-opened";
import { usePicture } from "@/hooks/use-picture";
import { useSize } from "@/hooks/use-size";
import type {
  CardOf,
  ImageFill,
  PicturesLook,
  Point,
  Rect,
  Style,
} from "@/model/types";
import { CARD_SIDE, imageSize, imageUrl } from "@/services/images";
import { addPictures, setData } from "@/store/actions";
import { clsx } from "@/utils";
import { fillCss } from "@/utils/style";
import type { Size } from "./model";
import {
  bringIn,
  gapBetween,
  mosaicOf,
  OPEN_GROW,
  ontoTile,
  openLength,
  panelsOf,
  picturesAt,
  placeOf,
  stepOf,
  stripsOf,
  swapAt,
  tileBox,
  wholeBox,
} from "./model";

/** For a text over a picture: in the page's colors, solid enough to read over any of them. */
const PLATE =
  "bg-(--page-card)/90 font-ui text-xs font-semibold text-(--page-text)";
const TILE =
  "relative block cursor-pointer overflow-hidden rounded-[var(--r)] border-0 bg-current/(--soft) p-0 active:opacity-70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--page-text)";
const ZOOM =
  "[&_[data-picture]]:transition-[scale] [&_[data-picture]]:duration-250 [&_[data-picture]]:ease-out hover:[&_[data-picture]]:scale-105 motion-reduce:[&_[data-picture]]:transition-none";

interface Props {
  card: CardOf<"pictures">;
}

export function Pictures({ card }: Props) {
  const { look, images, every, shuffle } = card.data;
  const step = stepOf(every, useNow(false), useOpened(card.id));
  const seed = shuffle ? card.id : "";
  const { status, busy, add, clear } = useAddImages(CARD_SIDE);
  const shown = images.filter((p) => p.visible);
  const [edited] = useEditedPicture(card.id);

  if (!images.length)
    return (
      <Empty
        busy={busy}
        status={status}
        onPick={async (files) => {
          const ids = await add(files);
          if (ids.length) addPictures(card.id, ids);
        }}
      />
    );
  if (!shown.length)
    return (
      <Message
        icon="eyeOff"
        title="All pictures are hidden"
        text="Press Ctrl+E to choose which ones show."
        keepButton
      >
        <button
          type="button"
          class={ACTION}
          onClick={() =>
            setData(card.id, {
              images: images.map((p) => ({ ...p, visible: true })),
            })
          }
        >
          Show all
        </button>
      </Message>
    );
  const tileRadius = tileRadiusOf(card.style);
  return (
    <div
      class="relative size-full overflow-clip"
      style={{
        "--r": `${tileRadius}px`,
        // Follows the card's corners, whatever its padding.
        borderRadius: card.style.radius
          .map((r) => `${Math.max(tileRadius, r - paddingOf(card.style))}px`)
          .join(" "),
      }}
    >
      {look === "full" ? (
        <Full pictures={shown} edited={edited} step={step} seed={seed} />
      ) : (
        <Many
          // Starts over with other pictures, e.g. once the hour changes.
          key={`${step} ${seed} ${shown.map((p) => p.image)}`}
          look={look}
          pictures={picturesAt(shown, step, seed)}
          edited={edited}
          style={card.style}
        />
      )}
      {status && !busy && (
        // Some of the files picked on the empty card couldn't be added.
        <button
          type="button"
          class={clsx(
            PLATE,
            "absolute top-2 left-2 flex h-7 max-w-[calc(100%-16px)] cursor-pointer items-center gap-2 rounded-lg border-0 px-2 hover:bg-(--page-card) focus-visible:outline-2 focus-visible:outline-(--page-text)",
          )}
          title={status}
          onClick={clear}
        >
          <span class="truncate" role="status">
            {status}
          </span>
          <span class="flex-none">
            <Icon name="close" />
          </span>
        </button>
      )}
    </div>
  );
}

/** Its thinnest side. */
const paddingOf = (style: Style) => Math.min(...style.padding);

/** Radius of the corners of each picture, px: almost none when they reach the edges of the card, more as its padding grows. */
const tileRadiusOf = (style: Style) =>
  Math.min(
    Math.max(3, Math.min(8, paddingOf(style))),
    Math.max(...style.radius) / 2,
  );

interface EmptyProps {
  busy: boolean;
  /** What to say about the files being added, or about those that couldn't be. */
  status: string;
  onPick: (files: File[]) => void;
}

/** An album waiting for its pictures. The large place adds them; on a small card it is the only one. */
const Empty = ({ busy, status, onPick }: EmptyProps) => (
  <div class="grid size-full grid-cols-3 grid-rows-3 gap-x-[var(--gx,4px)] gap-y-[var(--gy,4px)] overflow-clip [@container(width<260px)_or_(height<180px)]:grid-rows-2 [@container(width<150px)_or_(height<70px)]:grid-cols-1">
    {/* biome-ignore lint/a11y/noLabelWithoutControl: FileInput is its control */}
    <label
      class="col-span-2 row-span-2 flex min-w-0 cursor-pointer flex-col items-center justify-center gap-1 overflow-clip rounded-[3px] bg-(--card-accent)/(--soft) p-1 text-center hover:bg-(--card-accent)/(--hover) active:bg-(--card-accent)/(--press) has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-current [@container(width<150px)_or_(height<70px)]:col-span-1"
      title={status || "Add pictures"}
    >
      <span class="mb-1 grid size-9 flex-none place-items-center rounded-full bg-(--card-accent) text-(--page-text) [@container(width<150px)]:mb-0 [@container(width>=150px)_and_(height<110px)]:hidden [@container(height<50px)]:size-6">
        <Icon name="plus" />
      </span>
      <span
        class="max-w-full truncate text-[length:calc(15px*var(--ts))] font-semibold [@container(width<150px)]:sr-only"
        role="status"
      >
        {busy ? status : "Add pictures"}
      </span>
      {!busy && (
        <span
          class={clsx(
            "line-clamp-2 max-w-full text-[length:calc(12px*var(--ts))] [@container(width<150px)]:sr-only",
            SECONDARY,
            // An error shows on small cards too.
            !status &&
              "[@container(width<260px)]:hidden [@container(height<140px)]:hidden",
          )}
          role="status"
        >
          {status || "Photos or GIFs"}
        </span>
      )}
      <FileInput accept="image/*" multiple disabled={busy} onPick={onPick} />
    </label>
    {[0, 1, 2, 3, 4].map((i) => (
      <svg
        key={i}
        class={clsx(
          "size-full min-h-0 min-w-0 rounded-[3px] bg-(--card-accent)/(--faint) fill-(--card-accent)/(--soft) [@container(width<150px)_or_(height<70px)]:hidden",
          i > 1 && "[@container(width<260px)_or_(height<180px)]:hidden",
        )}
        viewBox="0 0 100 70"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <circle cx="70" cy="22" r="8" />
        <path d="M0 70 32 28 56 56 70 42 98 70Z" />
      </svg>
    ))}
  </div>
);

/** Turns pictures with the left and right keys, not together with others: Alt+Left leaves the page. */
function turnByKey(
  e: TargetedKeyboardEvent<HTMLElement>,
  onTurn: (by: number) => void,
) {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
  e.preventDefault();
  onTurn(e.key === "ArrowLeft" ? -1 : 1);
}

interface FullProps {
  pictures: ImageFill[];
  /** Id of the picture being edited, which shows meanwhile, unless it is hidden. */
  edited: string;
  step: number;
  seed: string;
}

/** One picture at a time. */
function Full({ pictures, edited, step, seed }: FullProps) {
  /** `turn`: the arrow presses, forward minus back. `side`: where the last one brings its picture from. */
  const [{ turn, side }, setTurn] = useState({ turn: 0, side: 0 });
  const go = (by: number) => setTurn({ turn: turn + by, side: by });
  const at = step + turn;
  return (
    // Takes the focus from a click anywhere on it, for the arrow keys.
    // biome-ignore lint/a11y/noStaticElementInteractions: the keys do the same as its buttons
    <div
      class="group absolute inset-0 outline-none"
      tabIndex={-1}
      onKeyDown={(e) => pictures.length > 1 && turnByKey(e, go)}
    >
      <Changing
        picture={
          pictures.find((p) => p.image === edited) ??
          picturesAt(pictures, at, seed)[0]
        }
        side={side}
      />
      <Turn
        at={placeOf(at, pictures.length)}
        count={pictures.length}
        onTurn={go}
      />
    </div>
  );
}

interface TurnProps {
  /** Place of the picture that shows, from 0. */
  at: number;
  count: number;
  /** 1 for the next picture, -1 for the one before. */
  onTurn: (by: number) => void;
}

/** More of them don't fit beside each other on a small card: numbers instead. */
const MAX_DOTS = 12;

const TURN =
  "opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100 group-has-focus-visible:opacity-100 motion-reduce:transition-none";
const ARROW = clsx(
  TURN,
  "absolute top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-(--page-card)/80 p-0 text-(--page-text) hover:bg-(--page-card)/90 active:bg-(--page-card) focus-visible:outline-2 focus-visible:outline-(--page-text) [@container(width<90px)]:hidden [@container(height<56px)]:hidden",
);

/** An arrow on each side and which picture it is, under the pointer or with the keyboard. In a `group`. */
function Turn({ at, count, onTurn }: TurnProps) {
  if (count < 2) return null;
  const dots = count <= MAX_DOTS;
  return (
    <>
      <CardIconButton
        icon="left"
        label="Previous picture"
        class={clsx(ARROW, "left-2.5")}
        onClick={() => onTurn(-1)}
      />
      <CardIconButton
        icon="right"
        label="Next picture"
        class={clsx(ARROW, "right-2.5")}
        onClick={() => onTurn(1)}
      />
      <span
        class={clsx(
          TURN,
          "pointer-events-none absolute bottom-2.5 left-1/2 flex h-5 -translate-x-1/2 items-center gap-[5px] rounded-full px-[9px] tabular-nums [@container(width<160px)]:hidden [@container(height<92px)]:hidden",
          dots ? "bg-(--page-card)/80" : PLATE,
        )}
        role="img"
        aria-label={`Picture ${at + 1} of ${count}`}
      >
        {dots
          ? Array.from({ length: count }, (_, i) => (
              <span
                key={i}
                class={clsx(
                  "h-1.5 rounded-full transition-[width] duration-150 ease-out motion-reduce:transition-none",
                  i === at
                    ? "w-[18px] bg-(--card-accent)"
                    : "w-1.5 bg-(--page-text)/(--soft)",
                )}
              />
            ))
          : `${at + 1} / ${count}`}
      </span>
    </>
  );
}

interface ManyProps {
  look: Exclude<PicturesLook, "full">;
  /** Every picture, the one to show first at the start. */
  pictures: ImageFill[];
  /** See FullProps. */
  edited: string;
  /** The card's look. */
  style: Style;
}

/** The looks that show several pictures at once, as many as fit in the card. */
function Many({ look, pictures, edited, style }: ManyProps) {
  const { ref, size } = useSize();
  const Look = { grid: Grid, panels: Panels, accordion: Accordion }[look];
  return (
    <div ref={ref} class="relative size-full">
      {size && size.w > 0 && size.h > 0 && (
        <Look pictures={pictures} edited={edited} style={style} size={size} />
      )}
    </div>
  );
}

interface LookProps {
  pictures: ImageFill[];
  edited: string;
  style: Style;
  size: Size;
}

/** Like an album: a click on a picture makes it grow out of its tile, another one sends it back. */
function Grid({ pictures, edited, style, size }: LookProps) {
  const mosaic = mosaicOf(pictures.length, size);
  const { cols, rows, tiles } = mosaic;
  const shown = bringIn(pictures, edited, tiles.length);
  /** The picture shown large. It stays, no longer open, until it is back in its tile. */
  const [large, setLarge] = useState({ image: "", open: false, side: 0 });
  const at = shown.findIndex((p) => p.image === large.image);
  const more = shown.length - tiles.length;
  const opener = useRef<HTMLElement>(null);
  /** The picture just sent back: its tile doesn't zoom on hover until the pointer leaves one, so that it lands without moving again. */
  const [still, setStill] = useState("");
  if (tiles.length === 1) return <Alone picture={shown[0]} />;
  return (
    <>
      <div
        class="grid size-full"
        style={{
          columnGap: `${gapBetween(style.gapX, cols, size.w)}px`,
          rowGap: `${gapBetween(style.gapY, rows, size.h)}px`,
          gridTemplate: `repeat(${rows}, minmax(0, 1fr)) / repeat(${cols}, minmax(0, 1fr))`,
        }}
      >
        {tiles.map(({ x, y, w, h }, i) => (
          <button
            key={shown[i].image}
            type="button"
            class={clsx(TILE, shown[i].image !== still && ZOOM)}
            style={{ gridArea: `${y + 1} / ${x + 1} / span ${h} / span ${w}` }}
            title="Show large"
            aria-label={`Show picture ${i + 1} large`}
            // Out of reach while covered.
            tabIndex={large.open && !edited ? -1 : 0}
            onPointerLeave={() => setStill("")}
            onClick={(e) => {
              opener.current = e.currentTarget;
              setLarge({ image: shown[i].image, open: true, side: 0 });
            }}
          >
            <Picture picture={shown[i]} />
            {more > 0 && i === tiles.length - 1 && (
              <span
                class={clsx(
                  PLATE,
                  "absolute right-1.5 bottom-1.5 grid h-6 place-items-center rounded-full px-2 tabular-nums",
                )}
                title={`${more} more: show large, then use the arrows`}
              >
                +{more}
              </span>
            )}
          </button>
        ))}
      </div>
      {/* Not over the one being edited. */}
      {large.image && !edited && (
        <Large
          pictures={shown}
          at={at}
          side={large.side}
          tile={tiles[at] && tileBox(mosaic, tiles[at], size, style)}
          size={size}
          open={large.open}
          onTurn={(by) =>
            setLarge({
              image: shown[placeOf(at + by, shown.length)].image,
              open: true,
              side: by,
            })
          }
          onClose={() => {
            opener.current?.focus();
            setStill(large.image);
            setLarge({ ...large, open: false });
          }}
          onClosed={() => setLarge({ image: "", open: false, side: 0 })}
        />
      )}
    </>
  );
}

interface LargeProps {
  pictures: ImageFill[];
  /** Place of the one to show. */
  at: number;
  /** Where it comes from: -1 left, 1 right, 0 its tile. */
  side: number;
  /** Place of its tile. Missing when it has none: it then fades out. */
  tile?: Rect;
  size: Size;
  /** Goes back to its tile when this turns false. */
  open: boolean;
  onTurn: (by: number) => void;
  onClose: () => void;
  onClosed: () => void;
}

interface Whole {
  picture: ImageFill;
  /** 0 × 0 when it can't be read. */
  natural: Size;
  side: number;
}

/** The whole picture, not cropped, over the others dimmed. The arrows go on to every other one, those without a tile too. */
function Large(props: LargeProps) {
  const { pictures, at, side, tile, size, open } = props;
  const { onTurn, onClose, onClosed } = props;
  const picture = pictures[at];
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  /** The last one shows, those before it are on their way out. */
  const [stack, setStack] = useState<Whole[]>([]);
  const ready = stack.length > 0;
  useEffect(() => {
    let active = true;
    imageSize(picture.image).then((natural) => {
      if (!active) return;
      setStack((all) => [
        // Turned back to one still on its way out: it comes in again.
        ...all.filter((w) => w.picture.image !== picture.image),
        { picture, natural, side },
      ]);
    });
    return () => {
      active = false;
    };
  }, [picture.image]);
  useEffect(() => {
    if (!box.current) return;
    if (open) return button.current?.focus();
    // None if it had no time to grow, or when motion is reduced. Opened again meanwhile: they are cancelled.
    const moves = box.current.getAnimations({ subtree: true });
    Promise.all(moves.map((m) => m.finished)).then(onClosed, () => {});
  }, [open, ready]);
  if (!ready) return null;
  const last = stack.at(-1)!;
  const speed = open ? "duration-250" : "duration-200";
  return (
    // On its way back, the tiles can already be clicked.
    // biome-ignore lint/a11y/noStaticElementInteractions: the keys do the same as its buttons
    <div
      ref={box}
      class="group absolute inset-0"
      inert={!open}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
        else turnByKey(e, onTurn);
      }}
    >
      <button
        ref={button}
        type="button"
        class="absolute inset-0 cursor-pointer overflow-hidden rounded-[var(--r)] border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--page-text)"
        title="Back to all pictures"
        aria-label="Back to all pictures"
        onClick={onClose}
      >
        <span
          class={clsx(
            "absolute inset-0 bg-(--page-card)/90 transition-opacity ease-out motion-reduce:transition-none starting:opacity-0",
            speed,
            !open && "opacity-0",
          )}
        />
        {stack.map((whole) => (
          <span
            key={whole.picture.image}
            class={clsx(
              "absolute inset-0 transition-opacity ease-out motion-reduce:transition-none",
              speed,
              whole.side !== 0 && "bring-in",
              (whole !== last || (!open && !tile)) && "opacity-0",
            )}
            style={{ "--side": whole.side }}
            onAnimationEnd={() =>
              setStack((all) => all.slice(all.indexOf(whole)))
            }
          >
            <WholePicture
              {...whole}
              tile={whole === last ? tile : undefined}
              size={size}
              open={open}
            />
          </span>
        ))}
      </button>
      {open && <Turn at={at} count={pictures.length} onTurn={onTurn} />}
    </div>
  );
}

interface WholeProps
  extends Whole,
    Pick<LargeProps, "tile" | "size" | "open"> {}

/** Grows out of its tile, unless it came from a side, and goes back to it. */
function WholePicture({
  picture,
  natural,
  side,
  tile,
  size,
  open,
}: WholeProps) {
  if (!natural.w)
    return (
      <span
        class={clsx(
          "absolute inset-0 grid place-items-center",
          !open && "hidden",
        )}
      >
        <Icon name="image" />
      </span>
    );
  const whole = wholeBox(natural, size);
  const from = tile && ontoTile(whole, tile, picture);
  return (
    <img
      class={clsx(
        "absolute origin-top-left transition-[transform,clip-path] ease-out motion-reduce:transition-none",
        side === 0 &&
          "starting:transform-(--from) starting:[clip-path:var(--cut)]",
        open ? "duration-250" : "duration-200",
        open || !from
          ? "[clip-path:inset(0_round_0px)]"
          : "transform-(--from) [clip-path:var(--cut)]",
      )}
      style={{
        left: `${whole.x}px`,
        top: `${whole.y}px`,
        width: `${whole.w}px`,
        height: `${whole.h}px`,
        ...(from && {
          "--from": `translate(${from.x}px, ${from.y}px) scale(${from.scale})`,
          "--cut": `inset(${from.cut.map((c) => `${c}px`).join(" ")} round calc(var(--r) / ${from.scale}))`,
        }),
      }}
      src={imageUrl(picture.image)}
      alt=""
      draggable={false}
    />
  );
}

/** Cut at a slant, like a page of manga. A click on a panel brings another picture. */
function Panels({ pictures, edited, style, size }: LookProps) {
  /** Image ids. The first ones show, the others wait for their turn. */
  const [line, setLine] = useState(() => pictures.map((p) => p.image));
  const panels = panelsOf(pictures.length, size, style);
  const shown = bringIn(
    line.map((id) => pictures.find((p) => p.image === id)!),
    edited,
    panels.length,
  );
  if (panels.length === 1) return <Alone picture={shown[0]} />;
  return (
    <>
      {panels.map((points, i) => (
        <Panel
          key={i}
          points={points}
          onClick={
            pictures.length > panels.length
              ? () => setLine(swapAt(line, i, panels.length))
              : undefined
          }
        >
          <Changing picture={shown[i]} side={0} />
        </Panel>
      ))}
    </>
  );
}

interface PanelProps {
  points: Point[];
  /** Missing when every picture already shows. */
  onClick?: () => void;
  children: ComponentChildren;
}

function Panel({ points, onClick, children }: PanelProps) {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const corners = points.map(([x, y]) => [x - left, y - top]);
  const style = {
    left: `${left}px`,
    top: `${top}px`,
    width: `${Math.max(...xs) - left}px`,
    height: `${Math.max(...ys) - top}px`,
    clipPath: `polygon(${corners.map(([x, y]) => `${x}px ${y}px`)})`,
  };
  const shape = "absolute block bg-current/(--soft) p-0";
  if (!onClick)
    return (
      <div class={shape} style={style}>
        {children}
      </div>
    );
  return (
    <button
      type="button"
      class={clsx(
        shape,
        ZOOM,
        "group cursor-pointer border-0 outline-none active:opacity-70",
      )}
      style={style}
      title="Another picture"
      aria-label="Another picture"
      onClick={onClick}
    >
      {children}
      {/* An outline would be cut off with the corners. Only its inner half shows. */}
      <svg
        class="absolute inset-0 hidden size-full fill-none stroke-(--page-text) stroke-[6] group-focus-visible:block"
        aria-hidden="true"
      >
        <polygon points={corners.join(" ")} />
      </svg>
    </button>
  );
}

/** One picture open, the others as thin strips beside it, or below it on a tall card. */
function Accordion({ pictures, edited, style, size: { w, h } }: LookProps) {
  const side = Math.max(w, h);
  const strips = stripsOf(pictures.length, side);
  const shown = bringIn(pictures, edited, strips).slice(0, strips);
  const [picked, setPicked] = useState(pictures[0].image);
  const find = (id: string) => shown.find((p) => p.image === id);
  // The picked one may have no room anymore.
  const open = find(edited) ?? find(picked) ?? shown[0];
  if (shown.length === 1) return <Alone picture={open} />;
  const tall = h > w;
  const gap = gapBetween(tall ? style.gapY : style.gapX, strips, side);
  const length = `${openLength(strips, side, gap)}px`;
  return (
    <div
      class={clsx("flex size-full", tall && "flex-col")}
      style={{ gap: `${gap}px` }}
    >
      {shown.map((picture, i) => (
        <button
          key={picture.image}
          type="button"
          class={clsx(
            TILE,
            "min-h-0 min-w-0 flex-1 transition-[flex-grow] duration-300 ease-out motion-reduce:transition-none",
            picture !== open && "hover:grow-[1.6]",
          )}
          style={picture === open ? { flexGrow: OPEN_GROW } : undefined}
          title={picture === open ? undefined : "Open this picture"}
          aria-label={`Picture ${i + 1}`}
          aria-pressed={picture === open}
          onClick={() => setPicked(picture.image)}
        >
          {/* As large as once open, in every strip: opening one uncovers its picture instead of resizing it. */}
          <Picture
            picture={picture}
            box={
              tall
                ? {
                    inset: `${picture.y}% 0 auto`,
                    height: length,
                    translate: `0 -${picture.y}%`,
                  }
                : {
                    inset: `0 auto 0 ${picture.x}%`,
                    width: length,
                    translate: `-${picture.x}%`,
                  }
            }
          />
        </button>
      ))}
    </div>
  );
}

interface AloneProps {
  picture: ImageFill;
}

/** The only picture, or the only one there is room for. */
const Alone = ({ picture }: AloneProps) => (
  <div class="absolute inset-0 overflow-hidden rounded-[var(--r)]">
    <Picture key={picture.image} picture={picture} />
  </div>
);

interface ChangingProps {
  picture: ImageFill;
  /** Where the next one comes from: -1 left, 1 right, 0 neither. */
  side: number;
}

/** A picture that fades into the next one when it changes. */
function Changing({ picture, side }: ChangingProps) {
  /** The last one is on its way in, over those before it. */
  const [stack, setStack] = useState([{ key: 0, picture, side }]);
  const last = stack.at(-1)!;
  if (last.picture !== picture)
    setStack(
      last.picture.image === picture.image
        ? // The same picture, edited.
          stack.with(-1, { ...last, picture })
        : [...stack, { key: last.key + 1, picture, side }],
    );
  /** Whether the last one will hide those before it. */
  const covers = picture.fit !== "fit" && picture.opacity === 100;
  return (
    <>
      {stack.map((item) => (
        <Picture
          key={item.key}
          picture={item.picture}
          fade
          // The first one comes up slowly, with the page.
          side={item.key ? item.side : undefined}
          leaving={item !== last && !covers}
          onShown={() =>
            setStack((all) => all.filter(({ key }) => key >= item.key))
          }
        />
      ))}
    </>
  );
}

interface PictureProps {
  /** Its image must not change: use a key. */
  picture: ImageFill;
  /** Fades in even if it was already loaded. */
  fade?: boolean;
  /** Takes the place of another picture: see bring-in. */
  side?: number;
  /** Fades out. */
  leaving?: boolean;
  /** CSS of the room for the picture, when it isn't just what it is in. */
  box?: Record<string, string>;
  onShown?: () => void;
}

/** Fills what it is in; an icon when the image is gone. */
function Picture({ picture, fade, side, leaving, box, onShown }: PictureProps) {
  const { url, late } = usePicture(picture.image);
  if (url === null) return null;
  return (
    <span
      class={clsx(
        "absolute inset-0 grid place-items-center",
        side !== undefined ? "bring-in" : (fade || late) && "fade-in",
        leaving &&
          "opacity-0 transition-opacity duration-300 ease-[ease] motion-reduce:transition-none",
      )}
      style={{ "--side": side, ...(url && box) }}
      onAnimationEnd={onShown}
    >
      {!url ? (
        <Icon name="image" />
      ) : (
        <span data-picture class="absolute" style={fillCss(picture, url)} />
      )}
    </span>
  );
}
