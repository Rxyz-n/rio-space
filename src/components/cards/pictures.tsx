import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

import { FileInput } from "@/components/ui/file-input";
import type { IconName } from "@/components/ui/icon";
import { Icon } from "@/components/ui/icon";
import { useAddImages } from "@/hooks/use-add-images";
import { useEditedPicture } from "@/hooks/use-edited-picture";
import { useNow } from "@/hooks/use-now";
import { useOpened } from "@/hooks/use-opened";
import { usePicture } from "@/hooks/use-picture";
import { useSize } from "@/hooks/use-size";
import type { Box, Point, Size } from "@/model/pictures";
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
} from "@/model/pictures";
import type { CardOf, ImageFill, PicturesLook, Style } from "@/model/types";
import { CARD_SIDE, imageSize, imageUrl } from "@/services/images";
import { addPictures, setData } from "@/store/actions";
import { clsx } from "@/utils";
import { fillCss } from "@/utils/style";
import { ACTION, Message } from "./message";
import { WHOLE_CARD } from "./styles";

/** Dark whatever the card's colors, so that it reads over any picture. */
const PLATE = "h-7 rounded-lg bg-shade/72 font-ui text-xs text-ink";
const PLATE_BUTTON =
  "cursor-pointer border-0 p-0 hover:bg-shade/90 active:bg-shade focus-visible:outline-2 focus-visible:outline-ink";
const TILE =
  "relative block cursor-pointer overflow-hidden rounded-[var(--r)] border-0 bg-current/10 p-0 active:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-current";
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
      <Message
        icon="image"
        title={busy || !status ? "No pictures yet" : status}
        text="Photos or GIFs from your computer."
        keepButton
      >
        {/* biome-ignore lint/a11y/noLabelWithoutControl: FileInput is its control */}
        <label
          class={clsx(
            ACTION,
            "has-focus-visible:outline-2 has-focus-visible:outline-current",
          )}
        >
          {busy ? status : "Add pictures"}
          <FileInput
            accept="image/*"
            multiple
            disabled={busy}
            onPick={async (files) => {
              const ids = await add(files);
              if (ids.length) addPictures(card.id, ids);
            }}
          />
        </label>
      </Message>
    );
  if (!shown.length)
    return (
      <Message
        icon="eyeOff"
        title="All pictures are hidden"
        text="Hold the card to choose which ones show."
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
  return (
    <>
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
          radius={Math.min(8, Math.max(...card.style.radius) / 2)}
        />
      )}
      {status && !busy && (
        // Some of the files picked on the empty card couldn't be added.
        <button
          type="button"
          class={clsx(
            PLATE,
            PLATE_BUTTON,
            "absolute top-0 left-0 flex max-w-full items-center gap-2 px-2",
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
    </>
  );
}

interface FullProps {
  pictures: ImageFill[];
  /** Id of the picture being edited, which shows meanwhile, unless it is hidden. */
  edited: string;
  step: number;
  seed: string;
}

/** One picture over the whole card, its padding included. */
function Full({ pictures, edited, step, seed }: FullProps) {
  /** `turn`: the arrow presses, forward minus back. `side`: where the last one brings its picture from. */
  const [{ turn, side }, setTurn] = useState({ turn: 0, side: 0 });
  const go = (by: number) => setTurn({ turn: turn + by, side: by });
  const at = step + turn;
  return (
    <div class={clsx("group [container-type:size]", WHOLE_CARD)}>
      <Changing
        picture={
          pictures.find((p) => p.image === edited) ??
          picturesAt(pictures, at, seed)[0]
        }
        side={side}
      />
      {pictures.length > 1 && (
        <div class="absolute right-3 bottom-3 flex gap-1 opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100 has-focus-visible:opacity-100 motion-reduce:transition-none [@container(width<90px)]:hidden [@container(height<56px)]:hidden">
          <span
            class={clsx(
              PLATE,
              "grid place-items-center px-2 font-semibold tabular-nums [@container(width<220px)]:hidden",
            )}
          >
            {placeOf(at, pictures.length) + 1} / {pictures.length}
          </span>
          <Arrow icon="left" label="Previous picture" onClick={() => go(-1)} />
          <Arrow icon="right" label="Next picture" onClick={() => go(1)} />
        </div>
      )}
    </div>
  );
}

interface ArrowProps {
  icon: IconName;
  label: string;
  onClick: () => void;
}

const Arrow = ({ icon, label, onClick }: ArrowProps) => (
  <button
    type="button"
    class={clsx(PLATE, PLATE_BUTTON, "grid w-7 place-items-center")}
    title={label}
    aria-label={label}
    onClick={onClick}
  >
    <Icon name={icon} />
  </button>
);

interface ManyProps {
  look: Exclude<PicturesLook, "full">;
  /** Every picture, the one to show first at the start. */
  pictures: ImageFill[];
  /** See FullProps. */
  edited: string;
  /** The card's look. */
  style: Style;
  /** Of the corners of each picture, px. */
  radius: number;
}

/** The looks that show several pictures at once, as many as fit in the card. */
function Many({ look, pictures, edited, style, radius }: ManyProps) {
  const { ref, size } = useSize();
  const Look = { grid: Grid, panels: Panels, accordion: Accordion }[look];
  return (
    <div ref={ref} class="relative size-full" style={{ "--r": `${radius}px` }}>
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
  const [large, setLarge] = useState({ image: "", open: false });
  const at = shown.findIndex((p) => p.image === large.image);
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
              setLarge({ image: shown[i].image, open: true });
            }}
          >
            <Picture picture={shown[i]} />
          </button>
        ))}
      </div>
      {/* Not over the one being edited. */}
      {large.image && !edited && (
        <Large
          key={large.image}
          picture={shown[at]}
          tile={tiles[at] && tileBox(mosaic, tiles[at], size, style)}
          size={size}
          open={large.open}
          onClose={() => {
            opener.current?.focus();
            setStill(large.image);
            // The card may have become too small to have a tile for it.
            setLarge({ image: tiles[at] ? large.image : "", open: false });
          }}
          onClosed={() => setLarge({ image: "", open: false })}
        />
      )}
    </>
  );
}

interface LargeProps {
  picture: ImageFill;
  /** Place of its tile. Missing when there is no room for it anymore. */
  tile?: Box;
  size: Size;
  /** Goes back to its tile when this turns false. */
  open: boolean;
  onClose: () => void;
  onClosed: () => void;
}

/** The whole picture, not cropped, over the others dimmed. */
function Large({ picture, tile, size, open, onClose, onClosed }: LargeProps) {
  const button = useRef<HTMLButtonElement>(null);
  const [natural, setNatural] = useState<Size | null>(null);
  useEffect(() => {
    let active = true;
    imageSize(picture.image).then((found) => active && setNatural(found));
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!button.current) return;
    if (open) return button.current.focus();
    // None if it had no time to grow, or when motion is reduced. Opened again meanwhile: they are cancelled.
    const moves = button.current.getAnimations({ subtree: true });
    Promise.all(moves.map((m) => m.finished)).then(onClosed, () => {});
  }, [open, natural]);
  if (!natural) return null;
  const whole = wholeBox(natural, size);
  const from = tile && ontoTile(whole, tile, picture);
  const speed = open ? "duration-250" : "duration-200";
  return (
    <button
      ref={button}
      type="button"
      class="absolute inset-0 cursor-pointer overflow-hidden rounded-[var(--r)] border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-current"
      title="Back to all pictures"
      aria-label="Back to all pictures"
      // On its way back, the tiles can already be clicked.
      inert={!open}
      onClick={onClose}
    >
      <span
        class={clsx(
          "absolute inset-0 bg-shade/85 transition-opacity ease-out motion-reduce:transition-none starting:opacity-0",
          speed,
          !open && "opacity-0",
        )}
      />
      {natural.w ? (
        // Not draggable: dragging the image would break press and hold.
        <img
          class={clsx(
            "absolute origin-top-left transition-[transform,clip-path] ease-out motion-reduce:transition-none starting:transform-(--from) starting:[clip-path:var(--cut)]",
            speed,
            open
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
      ) : (
        <span
          class={clsx(
            "absolute inset-0 grid place-items-center",
            !open && "hidden",
          )}
        >
          <Icon name="image" />
        </span>
      )}
    </button>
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
  const shape = "absolute block bg-current/10 p-0";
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
        "group cursor-pointer border-0 outline-none active:opacity-80",
      )}
      style={style}
      title="Another picture"
      aria-label="Another picture"
      onClick={onClick}
    >
      {children}
      {/* An outline would be cut off with the corners. Only its inner half shows. */}
      <svg
        class="absolute inset-0 hidden size-full fill-none stroke-ink stroke-[6] group-focus-visible:block"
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
