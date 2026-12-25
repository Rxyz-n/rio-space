import { useId } from "preact/hooks";

import { STONES } from "@/model/stones";
import type { StaminaShape, StoneShape } from "@/model/types";
import { clamp, clsx } from "@/utils";

const STEPS = ["--faint", "--soft", "--hover", "--press", "--edge"];
const see = (step: string) =>
  `color-mix(in srgb, var(--card-accent) var(${step}), transparent)`;
/** The light and dark sides: the accent color, or up to four steps toward the page's card color. */
const side = (shade: number) =>
  shade
    ? `color-mix(in srgb, var(--page-card) var(${STEPS[shade - 1]}), var(--card-accent))`
    : "var(--card-accent)";

const ART = "block overflow-visible";
const GLOW =
  "[filter:drop-shadow(0_0_6px_color-mix(in_srgb,var(--card-accent)_var(--press),transparent))]";

interface Props {
  /** How full, from 0 to 1. From 1 on it glows and sparkles, unless it is `still`. */
  level: number;
  still?: boolean;
  /** Its size. */
  class: string;
}

interface ArtProps extends Props {
  shape: StaminaShape;
}

/** The shape of a game, as full as its stamina. */
export const StaminaArt = ({ shape, ...props }: ArtProps) =>
  shape === "blossom" ? (
    <Blossom {...props} />
  ) : (
    <Stone shape={shape} {...props} />
  );

interface StoneProps extends Props {
  shape: StoneShape;
}

/** A cut stone whose facets light up one after another, from the bottom up. */
function Stone({ shape, level, still, class: size }: StoneProps) {
  const id = useId();
  const { outline, facets } = STONES[shape];
  const lit = level * facets.length;
  const sparkling = level >= 1 && !still;
  return (
    <svg
      class={clsx(ART, sparkling && GLOW, size)}
      viewBox="0 0 100 130"
      stroke-width="1.5"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {level < 1 && (
        <path
          d={outline}
          fill="none"
          stroke={see("--edge")}
          stroke-width="3.5"
        />
      )}
      {facets.map(({ shade, d }, i) => {
        const part = lit - i;
        if (part >= 1)
          return (
            <path key={d} d={d} fill={side(shade)} stroke="var(--page-card)" />
          );
        return (
          <g key={d}>
            <path
              d={d}
              fill={see(shade % 2 ? "--faint" : "--soft")}
              stroke={see("--hover")}
            />
            {part > 0 && <path d={d} fill={see(STEPS[Math.floor(part * 5)])} />}
          </g>
        );
      })}
      {sparkling && (
        <>
          <clipPath id={id}>
            <path d={outline} />
          </clipPath>
          <g clip-path={`url(#${id})`}>
            <path
              class="glint"
              d="M30-5H52L22 135H0Z"
              fill="color-mix(in srgb, var(--page-card) var(--hover), transparent)"
            />
          </g>
          <Sparkles
            places={[
              [13, 16, 0.8],
              [96, 46, 0.55],
              [88, 112, 0.7],
            ]}
          />
        </>
      )}
    </svg>
  );
}

const PETAL = "M0 0C-20-10-29-36-10-55L0-46L10-55C29-36 20-10 0 0Z";
const PETAL_SHADES = [0, 2, 1, 2, 1];

/** A cherry blossom whose petals open one after another, a fifth each. */
function Blossom({ level, still, class: size }: Props) {
  const sparkling = level >= 1 && !still;
  return (
    <svg
      class={clsx(ART, sparkling && GLOW, size)}
      viewBox="1 9 118 116"
      stroke-width="1.5"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <g transform="translate(60 70) scale(1.05)">
        {PETAL_SHADES.map((shade, i) => {
          const open = clamp(level * 5 - i, 0, 1);
          return (
            <g key={i} transform={`rotate(${i * 72})`}>
              {/* Hides the petal under it. */}
              <path
                d={PETAL}
                fill="var(--page-card)"
                stroke="var(--page-card)"
              />
              <path d={PETAL} fill={see("--soft")} stroke={see("--edge")} />
              {open > 0 && (
                <g transform={`scale(${0.35 + 0.65 * open})`}>
                  <path
                    d={PETAL}
                    fill={side(shade)}
                    stroke="var(--page-card)"
                  />
                  {open === 1 && (
                    <path
                      d="M0-8V-30M-4-10L-9-26M4-10L9-26"
                      fill="none"
                      stroke="var(--page-card)"
                      stroke-linecap="round"
                    />
                  )}
                </g>
              )}
            </g>
          );
        })}
        <g fill="currentColor">
          {PETAL_SHADES.map((_, i) => (
            <g key={i} transform={`rotate(${i * 72 + 36})`}>
              <path d="M0 0V-13" stroke="currentColor" />
              <circle cy="-15" r="2.4" />
            </g>
          ))}
          <circle r="4" />
        </g>
      </g>
      {sparkling && (
        <>
          <g transform="translate(96 26) scale(.2)">
            <path class="petal-fall" d={PETAL} fill="var(--card-accent)" />
          </g>
          <Sparkles
            places={[
              [14, 22, 0.8],
              [112, 40, 0.55],
              [104, 118, 0.7],
            ]}
          />
        </>
      )}
    </svg>
  );
}

interface SparklesProps {
  /** x, y and size of three. */
  places: [number, number, number][];
}

/** Small lights that take turns. */
const Sparkles = ({ places }: SparklesProps) => (
  <>
    {places.map(([x, y, size], i) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${size})`}>
        <path
          class="sparkle"
          style={{ animationDelay: `${i * 1.5}s` }}
          d="M0-9L2-2L9 0L2 2L0 9L-2 2L-9 0L-2-2Z"
          fill="var(--card-accent)"
        />
      </g>
    ))}
  </>
);
