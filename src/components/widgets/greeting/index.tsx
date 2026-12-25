import { SkyScene } from "@/components/shared/sky-scene";
import { TRIM } from "@/components/shared/styles";
import { useNow } from "@/hooks/use-now";
import type { CardData, Style } from "@/model/types";
import { clsx } from "@/utils";
import { isDark } from "@/utils/color";

/** Greeting for an hour from 0 to 23. The small hours still count as the evening before. */
function greeting(hour: number) {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 18) return "Good afternoon";
  return "Good evening";
}

/** Size of the greeting above a name, next to the name. */
const SMALL = 0.4;

interface Props {
  data: CardData["greeting"];
  /** The card's text style. */
  text: Style["text"];
}

export function Greeting({ data, text }: Props) {
  const hour = useNow(false).getHours();
  const scene = data.look === "scene";
  const name = data.name.trim();
  const words = greeting(hour);
  const wide = text.weight < 600 ? 0.6 : 0.7;
  // Estimated widths in em of the large line. From the longest greeting, so the size stays the same all day. Long names wrap.
  const large = name
    ? Math.max(name.length * 0.7, "Good afternoon".length * wide * SMALL)
    : "Good afternoon".length * 0.7;
  const oneLine = `Good afternoon, ${name}`.length * 0.7;
  return (
    <>
      {scene && (
        <SkyScene hour={hour} align={text.align} light={isDark(text.color)} />
      )}
      <div
        class={clsx(
          "[--room:100cqw] text-[length:calc(max(16px,min(var(--room)/var(--w),17cqw,48cqh))*var(--ts))] leading-[calc(1.2*var(--lh))] [overflow-wrap:anywhere] [@container(height<48px)]:text-[length:calc(max(14px,min(var(--room)/var(--one),62cqh))*var(--ts))]",
          // On wide cards the sun or moon is beside the words, on others above them. The smallest cards only show the scene.
          scene &&
            "relative @max-[70px]:hidden [@container(aspect-ratio>2.4)]:w-(--room) [@container(aspect-ratio>2.4)]:[--room:max(48cqw,88cqw_-_100cqh)]",
          scene && (text.align === "end" ? "ml-auto" : "mr-auto"),
          text.trim && TRIM,
        )}
        style={{ "--w": large, "--one": name ? oneLine : large }}
      >
        {name && (
          // On low cards, both are on one line; narrow ones only have room for the name.
          <span class="block text-[length:max(13px,0.4em)] [@container(height<48px)]:inline [@container(height<48px)]:text-[1em] [@container(height<48px)_and_(width<130px)]:hidden">
            {words}
            <span class="hidden [@container(height<48px)]:inline">, </span>
          </span>
        )}
        <span style={{ fontWeight: Math.max(text.weight, 600) }}>
          {name || words}
        </span>
      </div>
    </>
  );
}
