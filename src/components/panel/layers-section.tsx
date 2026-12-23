import type { ComponentChildren } from "preact";
import { Fragment } from "preact";

import { IconButton } from "@/components/ui/icon-button";
import { Section } from "@/components/ui/section";
import {
  DARK,
  DEFAULT_BORDER,
  DEFAULT_SHADOW,
  MAX_BORDERS,
  MAX_FILLS,
  MAX_SHADOWS,
  solid,
} from "@/model/constants";
import type { Border, Fill, Shadow } from "@/model/types";
import { BorderItem } from "./border-item";
import { FillItem } from "./fill-item";
import { ShadowItem } from "./shadow-item";

/** What the item of one layer gets from its list. */
export interface LayerProps<T> {
  isTop: boolean;
  isBottom: boolean;
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (layer: T, key?: string) => void;
  /** 1: up one layer, -1: down one layer. */
  onMove: (by: 1 | -1) => void;
  onRemove: () => void;
}

interface Props<T> {
  /** "Fill", "Border": also in the label of the button that adds one. */
  title: string;
  layers: T[];
  max: number;
  /** The layer the button adds. */
  add: () => T;
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (layers: T[], key?: string) => void;
  /** See Section. */
  onReset?: () => void;
  children: (layer: T, props: LayerProps<T>) => ComponentChildren;
}

/** Layers drawn one over another. The topmost is listed first, like in Figma; in the data it comes last. */
function LayersSection<T>({
  title,
  layers,
  max,
  add,
  onChange,
  onReset,
  children,
}: Props<T>) {
  return (
    <Section
      title={title}
      onReset={onReset}
      action={
        layers.length < max && (
          <IconButton
            icon="plus"
            label={`Add ${title.toLowerCase()}`}
            onClick={() => onChange([...layers, add()])}
          />
        )
      }
    >
      {layers
        .map((layer, i) => (
          <Fragment key={i}>
            {children(layer, {
              isTop: i === layers.length - 1,
              isBottom: i === 0,
              onChange: (next, key) =>
                onChange(layers.with(i, next), key && `${i}.${key}`),
              onMove: (by) =>
                onChange(layers.with(i, layers[i + by]).with(i + by, layer)),
              onRemove: () => onChange(layers.toSpliced(i, 1)),
            })}
          </Fragment>
        ))
        .reverse()}
    </Section>
  );
}

interface FillsProps {
  fills: Fill[];
  /** See FillItem. */
  auto?: string;
  onChange: (fills: Fill[], key?: string) => void;
  onReset?: () => void;
}

export const FillsSection = ({ fills, auto, ...rest }: FillsProps) => (
  <LayersSection
    title="Fill"
    layers={fills}
    max={MAX_FILLS}
    add={() => solid(DARK, fills.length ? 20 : 100)}
    {...rest}
  >
    {(fill, props) => <FillItem fill={fill} auto={auto} {...props} />}
  </LayersSection>
);

interface BordersProps {
  borders: Border[];
  /** See BorderItem. */
  solidOnly?: boolean;
  onChange: (borders: Border[], key?: string) => void;
  onReset?: () => void;
}

export const BorderSection = ({
  borders,
  solidOnly,
  ...rest
}: BordersProps) => (
  <LayersSection
    title="Border"
    layers={borders}
    max={MAX_BORDERS}
    add={() => DEFAULT_BORDER}
    {...rest}
  >
    {(border, props) => (
      <BorderItem border={border} solidOnly={solidOnly} {...props} />
    )}
  </LayersSection>
);

interface ShadowsProps {
  shadows: Shadow[];
  /** See ShadowItem. */
  dropOnly?: boolean;
  onChange: (shadows: Shadow[], key?: string) => void;
  onReset?: () => void;
}

export const ShadowSection = ({ shadows, dropOnly, ...rest }: ShadowsProps) => (
  <LayersSection
    title="Shadow"
    layers={shadows}
    max={MAX_SHADOWS}
    add={() => DEFAULT_SHADOW}
    {...rest}
  >
    {(shadow, props) => (
      <ShadowItem shadow={shadow} dropOnly={dropOnly} {...props} />
    )}
  </LayersSection>
);
