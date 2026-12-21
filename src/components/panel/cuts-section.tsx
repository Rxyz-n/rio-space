import { FieldGroup } from "@/components/ui/field-group";
import { IconButton } from "@/components/ui/icon-button";
import { NumberField } from "@/components/ui/number-field";
import { Section } from "@/components/ui/section";
import { Select } from "@/components/ui/select";
import { BORDER_SIDES, CORNERS, CUT_TYPES } from "@/model/constants";
import type { Corner, Cut } from "@/model/types";

const NEW: Record<Cut["type"], Cut> = {
  corner: { type: "corner", corner: "topLeft", size: 24 },
  notch: { type: "notch", side: "top", at: 50, width: 52, depth: 6 },
  recess: { type: "recess", side: "left", from: 30, to: 70, depth: 5 },
};

/** A cut of another type, on the same side when both have one. */
const convert = (cut: Cut, type: Cut["type"]): Cut => {
  const next = NEW[type];
  return cut.type !== "corner" && next.type !== "corner"
    ? { ...next, side: cut.side }
    : next;
};

interface ItemProps {
  cut: Cut;
  onChange: (cut: Cut, key?: string) => void;
  onRemove: () => void;
}

/** One cut in the panel: its type, a button to delete it, and the fields for that type. */
function CutItem({ cut, onChange, onRemove }: ItemProps) {
  const depth = (dent: Exclude<Cut, { type: "corner" }>) => (
    <NumberField
      tag="D"
      label="Depth"
      value={dent.depth}
      onChange={(depth) => onChange({ ...dent, depth }, "depth")}
    />
  );
  return (
    <FieldGroup>
      <div class="flex items-center">
        <div class="mr-auto w-24">
          <Select
            label="Cut type"
            value={cut.type}
            options={CUT_TYPES}
            onChange={(type) => onChange(convert(cut, type))}
          />
        </div>
        <IconButton icon="minus" label="Delete cut" onClick={onRemove} />
      </div>
      <div class="field-cells">
        {cut.type === "corner" ? (
          <>
            <Select
              label="Corner"
              value={cut.corner}
              options={CORNERS}
              onChange={(corner) => onChange({ ...cut, corner })}
            />
            <NumberField
              tag="Size"
              label="Size: how far the cut goes along each side"
              value={cut.size}
              onChange={(size) => onChange({ ...cut, size }, "size")}
            />
          </>
        ) : (
          <Select
            label="Side"
            value={cut.side}
            options={BORDER_SIDES}
            onChange={(side) => onChange({ ...cut, side })}
          />
        )}
        {cut.type === "notch" && (
          <>
            <NumberField
              tag="At %"
              label="Where its middle is along the side, from the left or the top"
              max={100}
              value={cut.at}
              onChange={(at) => onChange({ ...cut, at }, "at")}
            />
            <NumberField
              tag="W"
              label="Width"
              max={2000}
              value={cut.width}
              onChange={(width) => onChange({ ...cut, width }, "width")}
            />
            {depth(cut)}
          </>
        )}
        {cut.type === "recess" && (
          <>
            <NumberField
              tag="From %"
              label="Where it starts along the side, from the left or the top"
              max={100}
              value={cut.from}
              onChange={(from) => onChange({ ...cut, from }, "from")}
            />
            <NumberField
              tag="To %"
              label="Where it ends along the side, from the left or the top"
              max={100}
              value={cut.to}
              onChange={(to) => onChange({ ...cut, to }, "to")}
            />
            {depth(cut)}
          </>
        )}
      </div>
    </FieldGroup>
  );
}

interface Props {
  cuts: Cut[];
  /** `key` merges consecutive changes from the same field into one undo step. */
  onChange: (cuts: Cut[], key?: string) => void;
  /** See Section. */
  onReset?: () => void;
}

/** Corners, notches and recesses cut out of a card's edges. */
export function CutsSection({ cuts, onChange, onReset }: Props) {
  const add = () => {
    // A new corner goes where there isn't one yet.
    const taken = cuts.flatMap((c) => (c.type === "corner" ? c.corner : []));
    const corner =
      (Object.keys(CORNERS) as Corner[]).find((c) => !taken.includes(c)) ??
      "topLeft";
    onChange([...cuts, { type: "corner", corner, size: 24 }]);
  };
  return (
    <Section
      title="Cuts"
      onReset={onReset}
      action={<IconButton icon="plus" label="Add cut" onClick={add} />}
    >
      {cuts.map((cut, i) => (
        <CutItem
          key={i}
          cut={cut}
          onChange={(next, key) =>
            onChange(cuts.with(i, next), key && `${i}.${key}`)
          }
          onRemove={() => onChange(cuts.toSpliced(i, 1))}
        />
      ))}
    </Section>
  );
}
