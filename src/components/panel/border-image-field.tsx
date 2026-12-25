import { useDoc } from "@/hooks/use-doc";
import { useImage } from "@/hooks/use-image";
import { FRAMES } from "@/model/frames";
import type { Border } from "@/model/types";
import { CARD_SIDE, imageName, imageSize, imageUrl } from "@/services/images";
import type { Choice } from "./pick-dialog";
import { PickDialog, Picture } from "./pick-dialog";

/** Width a border gets with its first image, px: thinner, a frame can hardly be seen. */
const FRAME_WIDTH = 24;

interface FieldProps {
  image: string;
  onClick: () => void;
}

/** Field with the image of a border and its name; opens the ways to change it. */
export function BorderImageField({ image, onClick }: FieldProps) {
  const url = useImage(image);
  return (
    <button
      type="button"
      class="field flex h-7 min-w-0 cursor-pointer items-center gap-2 border-0 bg-transparent py-0 pr-2 pl-1 text-ink hover:bg-line/50 active:bg-line focus-ring -outline-offset-2"
      aria-haspopup="dialog"
      title="Choose a border image"
      onClick={onClick}
    >
      <span
        class="size-5 flex-none rounded border border-line bg-cover bg-center"
        style={{ backgroundImage: url ? `url("${url}")` : "none" }}
      />
      <span class="truncate">
        {FRAMES.get(image)?.name ?? (image ? imageName(image) : "Choose image")}
      </span>
    </button>
  );
}

interface DialogProps {
  open: boolean;
  onClose: () => void;
  border: Border;
  onChange: (border: Border) => void;
}

/** The images from the computer the page's borders use, the app's frames, and a button to add an image. */
export function BorderImageDialog({
  open,
  onClose,
  border,
  onChange,
}: DialogProps) {
  const { frame, components, cards } = useDoc().doc;
  const images = new Set(
    [frame, ...[...components, ...cards].map((c) => c.style)]
      .flatMap((s) => s.borders.map((b) => b.image))
      .filter((image) => image && !FRAMES.has(image)),
  );
  const pickImage = async (image: string) => {
    const { w, h } = await imageSize(image);
    onChange({
      ...border,
      image,
      ratio: w && h ? w / h : 1,
      width: border.image ? border.width : Math.max(border.width, FRAME_WIDTH),
    });
  };
  const toChoice = (
    id: string,
    name: string,
    url: string,
    onPick: () => void,
  ): Choice => ({
    id,
    name,
    picture: <Picture url={url} large />,
    pressed: border.image === id,
    onPick,
  });
  return (
    <PickDialog
      open={open}
      onClose={onClose}
      title="Choose a border image"
      noun="border image"
      groups={[
        {
          title: "Your images",
          choices: [...images].map((id) =>
            toChoice(id, imageName(id), imageUrl(id), () => pickImage(id)),
          ),
        },
        {
          title: "App frames",
          choices: [...FRAMES].map(([id, f]) =>
            toChoice(id, f.name, f.url, () =>
              onChange({ ...border, ...f.border, image: id, ratio: 1 }),
            ),
          ),
        },
      ]}
      onImage={pickImage}
      maxSide={CARD_SIDE}
      note="An image of a whole frame, empty in the middle. Its corners keep their shape; its sides stretch or repeat."
    />
  );
}
