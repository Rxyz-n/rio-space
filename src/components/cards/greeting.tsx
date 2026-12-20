import { useNow } from "@/hooks/use-now";
import type { CardData, Style } from "@/model/types";
import { clsx } from "@/utils";
import { SkyScene } from "./sky-scene";

/** Greeting for an hour from 0 to 23. The small hours still count as the evening before. */
function greeting(hour: number) {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 18) return "Good afternoon";
  return "Good evening";
}

interface Props {
  data: CardData["greeting"];
  /** The card's text style. */
  text: Style["text"];
}

export function Greeting({ data, text }: Props) {
  const hour = useNow(false).getHours();
  const scene = data.look === "scene";
  const name = data.name.trim();
  const withName = (words: string) => (name ? `${words}, ${name}` : words);
  // Estimated width in em, from the longest greeting so the size stays the same all day. Bold letters are wider. Long names wrap.
  const widthEm =
    withName("Good afternoon").length * (text.weight < 600 ? 0.6 : 0.7);
  return (
    <>
      {scene && <SkyScene hour={hour} align={text.align} />}
      <div
        class={clsx(
          "text-[length:calc(max(16px,min(100cqw/var(--w),62cqh))*var(--ts))] leading-[calc(1.2*var(--lh))] [overflow-wrap:anywhere]",
          scene && "relative max-w-[78%] @max-[70px]:hidden",
          // Chrome 133+; older versions keep the room.
          text.trim && "[text-box:trim-both_cap_alphabetic]",
        )}
        // In a scene, leaves room beside the words for the sun or moon. The smallest cards only show the scene.
        style={{ "--w": scene ? widthEm / 0.78 : widthEm }}
      >
        {withName(greeting(hour))}
      </div>
    </>
  );
}
