import type { ComponentChildren } from "preact";

import type { IconName } from "@/components/ui/icon";
import { Icon } from "@/components/ui/icon";
import { clsx } from "@/utils";
import { SECONDARY, TEXT, TRIMMED } from "./styles";

/** Look of a button on a card, in the card's text color. */
export const BUTTON =
  "cursor-pointer rounded-[0.5em] border-0 bg-current/(--soft) hover:bg-current/(--hover) active:bg-current/(--press) focus-visible:outline-2 focus-visible:outline-current";
const WITH_TEXT =
  "flex h-[max(24px,2.3em)] items-center px-[0.9em] text-[0.93em] font-semibold text-inherit no-underline";
/** A button with a text, or a link that looks like one. */
export const ACTION = clsx(BUTTON, WITH_TEXT);
/** The same in the card's accent color. */
export const ACCENT_ACTION = clsx(
  "cursor-pointer rounded-[0.5em] border-0 bg-(--card-accent)/(--soft) hover:bg-(--card-accent)/(--hover) active:bg-(--card-accent)/(--press) focus-visible:outline-2 focus-visible:outline-current",
  WITH_TEXT,
);

interface IconButtonProps {
  icon: IconName;
  label: string;
  class: string;
  onClick: () => void;
}

/** A button on a card with only an icon, its label shown as a tooltip. */
export const CardIconButton = ({
  icon,
  label,
  class: className,
  onClick,
}: IconButtonProps) => (
  <button
    type="button"
    class={className}
    title={label}
    aria-label={label}
    onClick={onClick}
  >
    <Icon name={icon} />
  </button>
);

interface Props {
  icon: IconName;
  title: string;
  text?: string;
  /** Keeps the button on small cards too: only the smallest lose it. */
  keepButton?: boolean;
  /** What can be done about it. */
  children?: ComponentChildren;
}

/** Shown instead of a widget with nothing to show, placed like the card's text. Small cards only have room for the icon and the title, the smallest only for the icon. */
export const Message = ({ icon, title, text, keepButton, children }: Props) => (
  <div
    title={title}
    class={clsx("flex max-w-full flex-col [align-items:var(--ax)]", TEXT)}
  >
    <span
      class={clsx(
        "mb-[0.6em] [&>svg]:size-[2.3em] [&>svg]:[stroke-width:1.4] @max-[200px]:[&>svg]:size-[1.75em] [@container(height<70px)_and_(width>=110px)]:hidden @max-[110px]:mb-0",
        SECONDARY,
      )}
    >
      <Icon name={icon} />
    </span>
    {/* One box, so that only above the title and below the text are trimmed. */}
    <div class={TRIMMED}>
      <div class="text-[1.2em] leading-[calc(1.25*var(--lh))] font-semibold @max-[200px]:text-[1em] @max-[110px]:sr-only">
        {title}
      </div>
      {text && (
        <div class={clsx("mt-[0.25em] text-[0.9em]", SECONDARY, ROOMY)}>
          {text}
        </div>
      )}
    </div>
    {children && (
      <div
        class={clsx(
          "mt-[0.85em]",
          keepButton
            ? "@max-[110px]:hidden [@container(height<105px)]:hidden"
            : ROOMY,
        )}
      >
        {children}
      </div>
    )}
  </div>
);

interface OfflineProps {
  title: string;
  text: string;
  /** Trying again right now. */
  loading: boolean;
  onRetry: () => void;
}

/** Shown when nothing could be downloaded, and nothing was saved before. */
export const Offline = ({ title, text, loading, onRetry }: OfflineProps) => (
  <Message icon="wifiOff" title={title} text={text}>
    <button type="button" class={ACTION} onClick={onRetry}>
      {loading ? "Trying…" : "Try again"}
    </button>
  </Message>
);

/** Parts of a message that need a card with room for them. */
const ROOMY = "@max-[200px]:hidden [@container(height<150px)]:hidden";
