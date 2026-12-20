import { NumberField } from "@/components/ui/number-field";
import { Select } from "@/components/ui/select";
import { GRADIENT_SHAPES } from "@/model/constants";
import type { Gradient } from "@/model/types";
import { clsx } from "@/utils";
import { StopsField } from "./stops-field";

interface Props<T extends Gradient> {
  fill: T;
  onChange: (fill: T, key?: string) => void;
}

/** Fields of a gradient: shape, angle, and its colors. */
export function GradientField<T extends Gradient>({
  fill,
  onChange,
}: Props<T>) {
  const { shape, angle, stops } = fill;
  return (
    <>
      <Select
        class={clsx(shape === "radial" && "col-span-2")}
        label="Gradient shape"
        value={shape}
        options={GRADIENT_SHAPES}
        onChange={(next) => onChange({ ...fill, shape: next })}
      />
      {shape === "linear" && (
        <NumberField
          tag="Angle"
          label="Gradient angle"
          max={360}
          value={angle}
          onChange={(n) => onChange({ ...fill, angle: n }, "angle")}
        />
      )}
      <StopsField
        stops={stops}
        onChange={(next, key) => onChange({ ...fill, stops: next }, key)}
      />
    </>
  );
}
