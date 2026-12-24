import type { ComponentChildren, FunctionComponent } from "preact";

import { useBattery } from "@/hooks/use-battery";
import { useSize } from "@/hooks/use-size";
import type { BatteryState, Battery as Reading } from "@/model/battery";
import { batteryText, litParts, stateOf } from "@/model/battery";
import type { BatteryLook, CardOf } from "@/model/types";
import { clamp, clsx } from "@/utils";
import { Message } from "./message";
import { ALERT, LED_TRIM, POSITIVE, SECONDARY, TRIM } from "./styles";

/** The page's Positive color while plugged in, Alert when low, otherwise the card's accent color. */
const COLORS: Record<BatteryState, string> = {
  charging: POSITIVE,
  low: ALERT,
  usual: "card-accent",
};
/** The empty part of a drawing. */
const OFF = "bg-(--card-accent)/(--soft)";
const LIGHTS = 10;
const HEARTS = 5;
/** A pixel heart, 7 × 6. */
const HEART =
  "M1 0h2v1H1zM4 0h2v1H4zM0 1h7v2H0zM1 3h5v1H1zM2 4h3v1H2zM3 5h1v1H3z";

/** What every look is drawn from. */
interface Shape {
  battery: Reading;
  state: BatteryState;
  /** Taller than wide: the drawing stands up. */
  tall: boolean;
  /** The card's room, px. */
  w: number;
  h: number;
  /** The card's Text size, 1 for 100%. */
  scale: number;
  trim: boolean;
}

interface Props {
  card: CardOf<"battery">;
}

/** The battery's level, and whether it is plugged in. */
export function Battery({ card }: Props) {
  const { text } = card.style;
  const battery = useBattery();
  // Measures the element below, so it is there in every case.
  const { ref, size } = useSize();
  if (battery === "none")
    return (
      <div
        ref={ref}
        class="flex size-full flex-col [align-items:var(--ax)] [justify-content:var(--ay)]"
      >
        <Message
          icon="battery"
          title="No battery info"
          text="This browser doesn't tell the battery level."
        />
      </div>
    );
  const Look = LOOKS[card.data.look];
  return (
    <div
      ref={ref}
      class="size-full"
      title={
        battery
          ? `Battery ${battery.level}%: ${batteryText(battery)}`
          : undefined
      }
    >
      {battery && size && (
        <Look
          battery={battery}
          state={stateOf(battery)}
          tall={size.h > size.w}
          {...size}
          scale={text.size / 100}
          trim={text.trim}
        />
      )}
    </div>
  );
}

/** Roughly, with its icon, px. */
const noteWidth = (letters: number, size: number) =>
  (letters * 0.56 + 1.3) * size;

interface LayoutProps {
  shape: Shape;
  /** After the number. */
  unit?: string;
  led?: boolean;
  /** The drawing already shows that it is charging. */
  bolt?: boolean;
  /** The drawing, in the room that the words leave. */
  children: ComponentChildren;
}

/** The percent, large, over the drawing; beside it on long cards. How long is left goes where there is room for it. */
function Layout({ shape, unit = "%", led, bolt, children }: LayoutProps) {
  const { battery, state, tall, w, h, scale, trim } = shape;
  const long = w > 3 * h;
  const em =
    scale *
    (long
      ? clamp(Math.min(h * (h < 56 ? 0.8 : 0.52), w * 0.15), 14, 72)
      : clamp(Math.min(w * (tall ? 0.28 : 0.22), h * 0.4), 18, 80));
  const small = Math.max(12, em * 0.3);
  // Room for "Full in 1h 12m", so that the words don't move as the text changes.
  const beside = !long && 2.7 * em + noteWidth(14, small) < w;
  const below =
    !beside &&
    noteWidth(batteryText(battery).length, small) < w &&
    h - em - small > (long ? 8 : 40);
  return (
    <div
      class={clsx(
        "flex size-full",
        long
          ? "items-center gap-[var(--gx,16px)]"
          : "flex-col gap-[var(--gy,10px)]",
      )}
    >
      <div
        class={clsx(
          "flex flex-none",
          below
            ? "flex-col gap-[4px] [align-items:var(--ax)]"
            : "items-center justify-between gap-[6px]",
        )}
      >
        <Percent
          battery={battery}
          size={em}
          unit={unit}
          trim={trim}
          led={led}
          // Positive may be too pale for text.
          color={led && state !== "charging" ? COLORS[state] : undefined}
        />
        <Note
          battery={battery}
          state={state}
          size={small}
          text={beside || below}
          bolt={!bolt}
        />
      </div>
      <div class="min-h-0 min-w-0 flex-1 self-stretch">{children}</div>
    </div>
  );
}

interface PercentProps {
  battery: Reading;
  /** Px. */
  size: number;
  unit: string;
  trim: boolean;
  led?: boolean;
  color?: string;
  /** All in the text color, over a fill. */
  plain?: boolean;
}

const Percent = ({
  battery,
  size,
  unit,
  trim,
  led,
  color,
  plain,
}: PercentProps) => (
  <div
    class={clsx(
      "leading-none whitespace-nowrap tabular-nums",
      color,
      trim && clsx(TRIM, led && LED_TRIM),
    )}
    style={{ fontSize: `${size}px` }}
  >
    <span
      class={clsx(
        led && "relative inline-block font-led leading-none font-normal",
        // These digits stand on the line and fill it to the top.
        led && !trim && "top-[0.085em]",
      )}
    >
      {battery.level}
    </span>
    <span
      class={clsx(
        "ml-[0.08em] text-[length:max(11px,0.45em)]",
        !plain && SECONDARY,
      )}
    >
      {unit}
    </span>
  </div>
);

interface NoteProps {
  battery: Reading;
  state: BatteryState;
  /** Px. */
  size: number;
  /** Otherwise only the sign. */
  text: boolean;
  bolt: boolean;
  /** In the text color, over a fill. */
  plain?: boolean;
}

/** How long is left, after a bolt while plugged in, or a warning sign when low. */
const Note = ({ battery, state, size, text, bolt, plain }: NoteProps) => (
  <div
    class={clsx(
      "flex items-center gap-[0.3em] leading-[calc(1.2*var(--lh))] whitespace-nowrap",
      !plain && (state === "low" ? ALERT : SECONDARY),
    )}
    style={{ fontSize: `${size}px` }}
  >
    {state === "charging" && bolt && <Bolt />}
    {state === "low" && <Warning />}
    {text && batteryText(battery)}
  </div>
);

interface BoltProps {
  /** On the drawing: as large as fits, outlined to stand out over the fill. */
  big?: boolean;
}

const Bolt = ({ big }: BoltProps) => (
  <svg
    aria-hidden="true"
    class={clsx(
      "block flex-none overflow-visible",
      big ? "absolute inset-0 m-auto h-[60%] max-h-[64px]" : "size-[1em]",
    )}
    viewBox="0 0 24 24"
  >
    <path
      d="M13 2 4 14h7l-1 8 9-12h-7z"
      fill="currentColor"
      stroke={big ? "var(--page-card)" : "none"}
      stroke-width="4"
      stroke-linejoin="round"
      paint-order="stroke"
    />
  </svg>
);

const Warning = () => (
  <svg
    class="block size-[1em] flex-none"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M8 2l7 12H1ZM8 6.5v3.4M8 12h0" />
  </svg>
);

interface ShellProps {
  shape: Shape;
  /** Over the fill. */
  children?: ComponentChildren;
}

/** A battery as large as its box, filled up to the level: the tip on top when it stands, at the right when it lies. */
function Shell({ shape, children }: ShellProps) {
  const { battery, state, tall } = shape;
  const { ref, size } = useSize();
  const thick = size ? Math.min(size.w, size.h) : 0;
  const pad = clamp(thick * 0.07, 2, 6);
  const radius = clamp(thick * 0.2, 4, 18);
  const tip = clamp(thick * 0.08, 3, 7);
  const level = `${battery.level}%`;
  return (
    <div
      ref={ref}
      class={clsx(
        "flex size-full items-center gap-[2px]",
        tall && "flex-col-reverse",
      )}
    >
      <div
        class={clsx("relative min-h-0 min-w-0 flex-1 self-stretch", OFF)}
        style={{ borderRadius: `${radius}px`, padding: `${pad}px` }}
      >
        <div class="flex size-full items-end">
          <i
            class={clsx("block bg-current", COLORS[state])}
            style={{
              borderRadius: `${radius - pad}px`,
              width: tall ? "100%" : level,
              height: tall ? level : "100%",
              [tall ? "minHeight" : "minWidth"]: `${radius - pad}px`,
            }}
          />
        </div>
        {children}
      </div>
      <i
        class={clsx("block flex-none", OFF)}
        style={
          tall
            ? {
                width: "36%",
                height: `${tip}px`,
                borderRadius: `${tip}px ${tip}px 0 0`,
              }
            : {
                width: `${tip}px`,
                height: "36%",
                borderRadius: `0 ${tip}px ${tip}px 0`,
              }
        }
      />
    </div>
  );
}

/** The battery drawn big, standing up in tall cards; the lightning bolt on it while plugged in. */
const Cell = (shape: Shape) => (
  <Layout shape={shape} bolt>
    <div
      class="mx-auto h-full"
      style={{ maxWidth: shape.tall ? `${shape.h * 0.4}px` : undefined }}
    >
      <Shell shape={shape}>{shape.battery.charging && <Bolt big />}</Shell>
    </div>
  </Layout>
);

/** Digits and ten slanted lights, lying in tall cards. While charging, the next light blinks. */
function Led(shape: Shape) {
  const { battery, state, tall } = shape;
  const lit = litParts(battery.level, LIGHTS);
  /** Blinks while charging. */
  const next = battery.charging && battery.level < 100 && lit;
  return (
    <Layout shape={shape} led>
      <div
        class={clsx(
          "flex size-full",
          tall ? "flex-col-reverse gap-[4px]" : "gap-[2.2%] px-[2%]",
        )}
      >
        {Array.from({ length: LIGHTS }, (_, i) => (
          <i
            key={i}
            class={clsx(
              "block min-h-0 min-w-0 flex-1 rounded-[3px]",
              !tall && "-skew-x-8",
              i < lit || i === next ? clsx("bg-current", COLORS[state]) : OFF,
              i === next && "blink motion-reduce:opacity-(--soft)",
            )}
          />
        ))}
      </div>
    </Layout>
  );
}

/** Five pixel hearts, 20% each, like a health bar in a game. While charging, the heart that fills beats; when low, the last one blinks. */
const Hp = (shape: Shape) => (
  <Layout shape={shape} unit={Math.min(shape.w, shape.h) < 56 ? "" : "/100"}>
    <Hearts battery={shape.battery} state={shape.state} />
  </Layout>
);

/** In one row, two rows or a column: whichever has the largest hearts. */
function Hearts({ battery, state }: Pick<Shape, "battery" | "state">) {
  const { ref, size } = useSize();
  const { w, h } = size ?? { w: 0, h: 0 };
  const gap = clamp(Math.min(w, h) * 0.06, 2, 8);
  const [cols, px] = [5, 3, 1]
    .map((n) => {
      const rows = Math.ceil(HEARTS / n);
      // A pixel of the hearts.
      return [
        n,
        Math.min(
          (w - (n - 1) * gap) / n / 7,
          (h - (rows - 1) * gap) / rows / 6,
        ),
      ];
    })
    .reduce((a, b) => (b[1] > a[1] ? b : a));
  const filling =
    battery.charging && battery.level < 100 && Math.floor(battery.level / 20);
  const lastLit = state === "low" && litParts(battery.level, HEARTS) - 1;
  return (
    <div ref={ref} class="relative size-full">
      {/* Out of the flow, so it never keeps its box from shrinking. */}
      <div
        class={clsx(
          "absolute inset-0 grid content-center",
          cols === 1 ? "justify-center" : "[justify-content:var(--ax)]",
        )}
        style={{
          gap: `${gap}px`,
          gridTemplateColumns: `repeat(${cols}, auto)`,
        }}
      >
        {px > 0 &&
          Array.from({ length: HEARTS }, (_, i) => (
            <svg
              key={i}
              aria-hidden="true"
              class={clsx(
                "block",
                i === filling && "beat",
                i === lastLit && "blink",
              )}
              viewBox="0 0 7 6"
              shape-rendering="crispEdges"
              style={{
                width: `${px * 7}px`,
                height: `${px * 6}px`,
                // A column fills from the bottom.
                order: cols === 1 ? -i : undefined,
              }}
            >
              <path
                class="opacity-(--soft)"
                d={HEART}
                fill="var(--card-accent)"
              />
              {/* Cut between two pixels. */}
              <path
                class={COLORS[state]}
                d={HEART}
                fill="currentColor"
                style={{
                  clipPath: `inset(0 ${7 - Math.ceil(clamp(battery.level / 20 - i, 0, 1) * 7)}px 0 0)`,
                }}
              />
            </svg>
          ))}
      </div>
    </div>
  );
}

/** The battery fills the card, the words inside it. */
function Inside(shape: Shape) {
  const { battery, state, tall, w, h, scale, trim } = shape;
  const em = scale * clamp(Math.min(w * (tall ? 0.3 : 0.25), h * 0.46), 14, 96);
  const small = Math.max(12, em * 0.3);
  const pad = clamp(Math.min(w, h) * 0.12, 7, 18);
  const text = batteryText(battery);
  const room =
    h - 2 * pad - em > 1.4 * small &&
    noteWidth(text.length, small) < w - 2 * pad - 8;
  return (
    <Shell shape={shape}>
      <div
        class={clsx(
          "absolute inset-0 flex [justify-content:var(--ay)]",
          room
            ? "flex-col gap-[4px] [align-items:var(--ax)]"
            : "items-center justify-between",
        )}
        style={{ padding: `${pad}px` }}
      >
        <Percent battery={battery} size={em} unit="%" trim={trim} plain />
        <Note
          battery={battery}
          state={state}
          size={small}
          text={room}
          bolt
          plain
        />
      </div>
    </Shell>
  );
}

const LOOKS: Record<BatteryLook, FunctionComponent<Shape>> = {
  cell: Cell,
  led: Led,
  hp: Hp,
  inside: Inside,
};
