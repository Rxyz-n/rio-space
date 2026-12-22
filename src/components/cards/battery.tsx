import type { ComponentChildren, FunctionComponent } from "preact";

import { useBattery } from "@/hooks/use-battery";
import { useSize } from "@/hooks/use-size";
import type { BatteryState, Battery as Reading } from "@/model/battery";
import { batteryText, litParts, stateOf } from "@/model/battery";
import { DARK, LIGHT } from "@/model/constants";
import type { BatteryLook, CardOf } from "@/model/types";
import { clamp, clsx } from "@/utils";
import { isDark } from "@/utils/style";
import { Message } from "./message";
import { GREEN, LED_TRIM, ONE_LINE, RED, TRIM } from "./styles";

/** Green while plugged in, red when low, otherwise the card's accent color or its text color. */
const COLORS: Record<BatteryState, string> = {
  charging: GREEN,
  low: RED,
  usual: "card-accent",
};
/** The empty part of a drawing, in the text color. */
const OFF = "bg-current/14";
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
  /** Only the percent and the drawing. */
  small: boolean;
  /** The card's room, px. */
  w: number;
  h: number;
  /** Size of the percent, px. */
  em: number;
  /** Text and drawing kept together by the card's gap, instead of at opposite ends. */
  together: boolean;
  trim: boolean;
  /** Color that reads on the drawing's fill. */
  contrast: string;
}

interface Props {
  card: CardOf<"battery">;
}

/** The battery's level, and whether it is plugged in. */
export function Battery({ card }: Props) {
  const { look } = card.data;
  const { gapY, text } = card.style;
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
  let content: ComponentChildren = null;
  if (battery && size) {
    const { w, h } = size;
    const tall = h > w;
    const small = tall ? w < 80 : h < 64;
    const base = tall
      ? small
        ? clamp(w * 0.3, 14, 40)
        : clamp(Math.min(w * 0.22, h * 0.14), 16, 72)
      : small
        ? clamp(h * 0.48, 14, 40)
        : clamp(Math.min(w * 0.14, h * 0.3), 18, 72);
    const Look = LOOKS[look];
    content = (
      <Look
        battery={battery}
        state={stateOf(battery)}
        tall={tall}
        small={small}
        w={w}
        h={h}
        em={(base * text.size) / 100}
        together={gapY !== null}
        trim={text.trim}
        contrast={isDark(text.color) ? LIGHT : DARK}
      />
    );
  }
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
      {content}
    </div>
  );
}

interface LayoutProps {
  shape: Shape;
  children: ComponentChildren;
}

/** The words above the drawing; on small wide cards, beside it. */
function Layout({ shape, children }: LayoutProps) {
  const { tall, small, together, em } = shape;
  return (
    <div
      class={clsx(
        "flex size-full",
        small && !tall
          ? "items-center [justify-content:var(--ax)] gap-[var(--gx,0.4em)]"
          : together
            ? "flex-col [justify-content:var(--ay)] gap-(--gy)"
            : "flex-col justify-between gap-[0.45em]",
      )}
      style={{ fontSize: `${em}px` }}
    >
      {children}
    </div>
  );
}

/** The percent, as large as the card allows. `hp`: out of 100, like health in a game; only the number on small cards. */
const Percent = ({ battery, trim, small, hp }: Shape & { hp?: boolean }) => (
  <div
    class={clsx("leading-none whitespace-nowrap tabular-nums", trim && TRIM)}
  >
    {battery.level}
    {hp ? (
      !small && <span class="text-[0.5em] opacity-70">/100</span>
    ) : (
      <span class="ml-[0.04em] text-[0.55em]">%</span>
    )}
  </div>
);

interface LineProps {
  battery: Reading;
  /** Not dimmed, over a fill. */
  bright?: boolean;
}

/** How long is left, with a lightning bolt while plugged in. */
const Line = ({ battery, bright }: LineProps) => (
  <div
    class={clsx(
      "mt-[0.3em] flex min-w-0 items-center [justify-content:var(--ax)] gap-[0.3em] text-[length:max(11px,0.42em)] leading-[calc(1.3*var(--lh))]",
      !bright && "opacity-70",
    )}
  >
    {battery.charging && <Bolt />}
    <span class={ONE_LINE}>{batteryText(battery)}</span>
  </div>
);

const Words = (shape: Shape & { bright?: boolean; hp?: boolean }) => (
  <div class="flex-none">
    <Percent {...shape} />
    {!shape.small && <Line battery={shape.battery} bright={shape.bright} />}
  </div>
);

interface BoltProps {
  /** Px, inside a drawing; otherwise as large as the text. */
  size?: number;
  /** Outline, to stand out over the fill. */
  stroke?: string;
}

const Bolt = ({ size, stroke }: BoltProps) => (
  <svg
    aria-hidden="true"
    class={clsx("block flex-none overflow-visible", !size && "size-[0.95em]")}
    width={size}
    height={size}
    viewBox="0 0 24 24"
  >
    <path
      d="M13 2 4 14h7l-1 8 9-12h-7z"
      fill="currentColor"
      stroke={stroke ?? "none"}
      stroke-width="3"
      stroke-linejoin="round"
      paint-order="stroke"
    />
  </svg>
);

/** The battery drawn big, standing up in tall cards; the lightning bolt on it while plugged in. */
function Cell(shape: Shape) {
  const { battery, state, tall, small, w, h, em } = shape;
  /** Height of a lying battery, width of a standing one. */
  const thick = tall
    ? small
      ? clamp(w * 0.5, 14, 48)
      : clamp(Math.min(w * 0.58, h * 0.45), 20, 160)
    : small
      ? em
      : clamp(h * 0.32, 16, 64);
  const border = Math.max(1.5, thick * 0.06);
  const body = (
    <div
      class="relative box-border min-h-0 flex-1 self-stretch border-solid border-current/55"
      style={{
        borderWidth: `${border}px`,
        borderRadius: `${thick * 0.22}px`,
        padding: `${thick * 0.075}px`,
      }}
    >
      <div class={clsx("flex size-full", tall ? "items-end" : "items-stretch")}>
        <i
          class={clsx("block bg-current", COLORS[state])}
          style={{
            borderRadius: `${thick * 0.12}px`,
            [tall ? "height" : "width"]: `${battery.level}%`,
            [tall ? "width" : "height"]: "100%",
          }}
        />
      </div>
      {battery.charging && (
        <div class="absolute inset-0 grid place-items-center">
          <Bolt size={thick * 0.6} stroke={shape.contrast} />
        </div>
      )}
    </div>
  );
  const nub = (
    <Nub
      tall={tall}
      long={`${thick * 0.35}px`}
      thin={thick * (tall ? 0.07 : 0.1)}
    />
  );
  const drawing = tall ? (
    <div
      class="flex min-h-0 flex-1 flex-col items-center self-center"
      style={{ width: `${thick}px` }}
    >
      {nub}
      {body}
    </div>
  ) : (
    <div
      class={clsx("flex flex-none items-center", !small && "self-stretch")}
      style={{
        height: `${thick}px`,
        width: small ? `${thick * 1.85}px` : undefined,
      }}
    >
      {body}
      {nub}
    </div>
  );
  return (
    <Layout shape={shape}>
      {/* Small tall cards: the number under the battery. */}
      {tall && small ? (
        <div class="flex size-full flex-col items-center gap-[0.3em]">
          {drawing}
          <Percent {...shape} />
        </div>
      ) : (
        <>
          <Words {...shape} />
          {drawing}
        </>
      )}
    </Layout>
  );
}

/** Digits and ten lights, like the LED look of CPU & RAM. While charging, the next light blinks. */
function Led(shape: Shape) {
  const { battery, state, tall, small, h, trim } = shape;
  const lit = litParts(battery.level, LIGHTS);
  /** Blinks while charging. */
  const next = battery.charging && battery.level < 100 && lit;
  const gap = clamp(Math.min(shape.w, h) * 0.025, 2, 5);
  const digits = (
    <div class={clsx("flex items-start whitespace-nowrap", COLORS[state])}>
      <span
        class={clsx(
          "font-led leading-none font-normal",
          trim ? clsx(TRIM, LED_TRIM) : "relative top-[0.085em]",
        )}
        style={{ fontSize: small ? "1em" : "1.25em" }}
      >
        {battery.level}
      </span>
      {!small && (
        <span class="ml-[0.2em] text-[length:max(11px,0.4em)] leading-none">
          %
        </span>
      )}
    </div>
  );
  const lights = (
    <div
      class={clsx(
        "flex",
        tall ? "min-h-0 flex-1 flex-col-reverse" : "flex-none",
      )}
      style={{
        gap: `${gap}px`,
        height: tall
          ? undefined
          : `${small ? clamp(h * 0.16, 5, 10) : clamp(h * 0.15, 6, 28)}px`,
      }}
    >
      {Array.from({ length: LIGHTS }, (_, i) => (
        <i
          key={i}
          class={clsx(
            "block min-h-0 min-w-0 flex-1",
            i < lit || i === next
              ? clsx("bg-current", COLORS[state], i === next && "blink")
              : OFF,
          )}
          style={{ borderRadius: `${small ? 2 : 3}px` }}
        />
      ))}
    </div>
  );
  return (
    <Layout shape={shape}>
      {small && !tall ? (
        <div class="flex w-full flex-col gap-[0.3em]">
          {digits}
          {lights}
        </div>
      ) : (
        <>
          <div
            class={clsx(
              "flex min-w-0 flex-none",
              tall
                ? "flex-col [align-items:var(--ax)]"
                : "items-start justify-between gap-[var(--gx,0.5em)]",
            )}
          >
            {digits}
            {!small && <Line battery={battery} />}
          </div>
          {lights}
        </>
      )}
    </Layout>
  );
}

/** Five pixel hearts, 20% each, like a health bar in a game. While charging, the heart that fills beats; when low, the last one blinks. */
function Hp(shape: Shape) {
  const { battery, state, tall, small, w, h, em } = shape;
  const gap = clamp(Math.min(w, h) * 0.03, 2, 8);
  /** Room the words take, roughly. */
  const words = small ? em * 1.3 : em * 2;
  // Each heart as large as it fits.
  const size = tall
    ? Math.max(4, Math.min((h - words - 4 * gap) / HEARTS, (w * 0.35 * 6) / 7))
    : Math.max(
        4,
        Math.min(((w - 4 * gap) / HEARTS) * (6 / 7), (h - words) * 0.95),
      );
  const filling =
    battery.charging && battery.level < 100 && Math.floor(battery.level / 20);
  const lastLit = state === "low" && litParts(battery.level, HEARTS) - 1;
  const hearts = (
    <div
      class={clsx(
        "flex",
        tall
          ? "min-h-0 flex-1 flex-col-reverse justify-between [align-items:var(--ax)]"
          : "flex-none [justify-content:var(--ax)]",
      )}
      style={{ gap: `${gap}px` }}
    >
      {Array.from({ length: HEARTS }, (_, i) => {
        const full = clamp(battery.level / 20 - i, 0, 1);
        const part = tall
          ? { y: 6 * (1 - full), width: 7, height: 6 * full }
          : { y: 0, width: 7 * full, height: 6 };
        return (
          <svg
            key={i}
            aria-hidden="true"
            class={clsx(
              "block flex-none",
              i === filling && "beat",
              i === lastLit && "blink",
            )}
            viewBox="0 0 7 6"
            shape-rendering="crispEdges"
            style={{ height: `${size}px`, width: `${(size * 7) / 6}px` }}
          >
            <path class="opacity-14" d={HEART} fill="currentColor" />
            {full > 0 && (
              // Cuts the heart to the part that is full.
              <svg
                aria-hidden="true"
                y={part.y}
                width={part.width}
                height={part.height}
                viewBox={`0 ${part.y} ${part.width} ${part.height}`}
              >
                <path class={COLORS[state]} d={HEART} fill="currentColor" />
              </svg>
            )}
          </svg>
        );
      })}
    </div>
  );
  return (
    <Layout shape={shape}>
      {small && !tall ? (
        <div class="flex w-full flex-col [align-items:var(--ax)] gap-[0.25em]">
          <Percent {...shape} hp />
          {hearts}
        </div>
      ) : (
        <>
          <Words {...shape} hp />
          {hearts}
        </>
      )}
    </Layout>
  );
}

/** The battery fills the card, the words inside it. Words over the fill change color to stay readable. */
function Inside(shape: Shape) {
  const { battery, state, tall, small, em } = shape;
  const border = small ? 2 : 2.5;
  const level = `${battery.level}%`;
  /** The part of the room that is empty. */
  const empty = `calc(100% - ${level})`;
  const ink =
    state === "usual"
      ? `var(--on-card-accent, ${shape.contrast})`
      : shape.contrast;
  const words = (dark: boolean) => (
    <div
      class="absolute inset-0 flex flex-col [align-items:var(--ax)] [justify-content:var(--ay)]"
      style={{
        padding: small ? "0.2em 0.3em" : "0.3em 0.35em",
        color: dark ? ink : undefined,
        clipPath: dark
          ? `inset(${tall ? `${empty} 0 0 0` : `0 ${empty} 0 0`})`
          : undefined,
      }}
    >
      <Words {...shape} bright={dark} />
    </div>
  );
  return (
    <div
      class={clsx("flex size-full items-center", tall && "flex-col-reverse")}
      style={{ fontSize: `${em}px` }}
    >
      <div
        class="relative box-border min-h-0 w-full min-w-0 flex-1 self-stretch border-solid border-current/55"
        style={{
          borderWidth: `${border}px`,
          borderRadius: `${small ? 9 : 12}px`,
          padding: `${small ? 3 : 4}px`,
        }}
      >
        <div
          class="relative size-full overflow-hidden"
          style={{ borderRadius: `${small ? 5 : 7}px` }}
        >
          <i
            class={clsx(
              "absolute bottom-0 left-0 block bg-current",
              COLORS[state],
            )}
            style={
              tall ? { right: 0, height: level } : { top: 0, width: level }
            }
          />
          {words(false)}
          {words(true)}
        </div>
      </div>
      <Nub tall={tall} long={tall ? "34%" : "30%"} thin={small ? 3 : 5} />
    </div>
  );
}

interface NubProps {
  tall: boolean;
  /** Along the battery's end, px or a share of it. */
  long: string;
  /** Px. */
  thin: number;
}

/** The battery's tip: on top when it stands, at the right when it lies. */
function Nub({ tall, long, thin }: NubProps) {
  const r = `${thin * 0.6}px`;
  return (
    <i
      class="block flex-none bg-current/55"
      style={
        tall
          ? {
              width: long,
              height: `${thin}px`,
              marginBottom: `${thin * 0.4}px`,
              borderRadius: `${r} ${r} 0 0`,
            }
          : {
              width: `${thin}px`,
              height: long,
              marginLeft: `${thin * 0.4}px`,
              borderRadius: `0 ${r} ${r} 0`,
            }
      }
    />
  );
}

const LOOKS: Record<BatteryLook, FunctionComponent<Shape>> = {
  cell: Cell,
  led: Led,
  hp: Hp,
  inside: Inside,
};
