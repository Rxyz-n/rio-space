import { useDoc } from "@/hooks/use-doc";
import { RIO } from "@/model/rio";
import type { Sticker } from "@/model/stickers";
import { STICKERS } from "@/model/stickers";
import type { CardData } from "@/model/types";
import {
  imageName,
  imageSize,
  imageUrl,
  STICKER_BYTES,
} from "@/services/images";
import { svgUrl } from "@/utils";
import type { Choice } from "./pick-dialog";
import { PickDialog, Picture } from "./pick-dialog";

type Picked = Pick<CardData["sticker"], "file" | "image">;

interface Props {
  open: boolean;
  onClose: () => void;
  data: CardData["sticker"];
  /** `ratio`: the sticker's width divided by its height. */
  onPick: (choice: Picked, ratio: number) => void;
}

/** Whether a sticker is a face: their files are named face-*. */
const isFace = (s: Sticker) => s.id.startsWith("face-");

/** The images from the computer the page's stickers use, the app's stickers, and a button to add an image. */
export function StickerDialog({ open, onClose, data, onPick }: Props) {
  const { cards } = useDoc().doc;
  const images = new Set(
    cards
      .flatMap((c) => (c.type === "sticker" ? [c.data.image] : []))
      .filter((image) => image && !RIO.has(image)),
  );
  const pickImage = async (image: string) => {
    const { w, h } = await imageSize(image);
    onPick({ file: data.file, image }, w && h ? w / h : 1);
  };
  const ofApp = (s: Sticker): Choice => ({
    id: s.id,
    name: s.name,
    picture: <Picture url={svgUrl(s.svg)} />,
    pressed: !data.image && data.file === s.id,
    onPick: () => onPick({ file: s.id, image: "" }, s.ratio),
  });
  const ofImage = (image: string, name: string, url: string): Choice => ({
    id: image,
    name,
    picture: <Picture url={url} />,
    pressed: data.image === image,
    onPick: () => pickImage(image),
  });
  return (
    <PickDialog
      open={open}
      onClose={onClose}
      title="Choose a sticker"
      noun="sticker"
      groups={[
        {
          title: "Your images",
          choices: [...images].map((id) =>
            ofImage(id, imageName(id), imageUrl(id)),
          ),
        },
        {
          title: "Stickers",
          choices: STICKERS.filter((s) => !isFace(s)).map(ofApp),
          byTitle: true,
        },
        {
          title: "Faces",
          choices: STICKERS.filter(isFace).map(ofApp),
          byTitle: true,
        },
        {
          title: "Rio",
          choices: [...RIO].map(([id, { name, url }]) =>
            ofImage(id, name, url),
          ),
          byTitle: true,
        },
      ]}
      onImage={pickImage}
      maxBytes={STICKER_BYTES}
      note={`A PNG, WebP, GIF or SVG with a see-through background, up to ${STICKER_BYTES / 1000} KB. Colors can be changed only in an SVG.`}
    />
  );
}
