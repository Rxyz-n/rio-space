import { useEffect, useState } from "preact/hooks";

/** Which card has a picture open in its panel, and the id of its image. Not saved. */
let edited = { card: "", image: "" };
const listeners = new Set<() => void>();

/** The picture of a card that is open in the panel, "" if there is none. The card shows it meanwhile, whatever its turn. */
export function useEditedPicture(
  card: string,
): [string, (image: string) => void] {
  const read = () => (edited.card === card ? edited.image : "");
  const [image, setImage] = useState(read);
  useEffect(() => {
    const update = () => setImage(read());
    listeners.add(update);
    return () => void listeners.delete(update);
  }, [card]);
  return [
    image,
    (next) => {
      edited = { card, image: next };
      for (const fn of listeners) fn();
    },
  ];
}
