import { SiteIcon } from "@/components/shared/site-icon";
import { Icon, isIconName } from "@/components/ui/icon";
import { newSite } from "@/model/constants";
import type { IconChoice } from "@/model/types";
import { clsx } from "@/utils";

interface Props {
  choice: IconChoice;
  /** Its size, as the size of text, and its color. */
  class: string;
}

/** The icon of a search box: the magnifier, in the text color, until another one is chosen. An icon of the app is drawn the same way. */
export const SearchLogo = ({ choice, class: size }: Props) => (
  <span class={clsx("block flex-none leading-none", size)}>
    {choice.icon || choice.logo || choice.image ? (
      <SiteIcon
        site={{ ...newSite(""), ...choice, title: "Search" }}
        // An emoji or a letter goes without a tile.
        color={choice.icon ? "mono" : "tiles"}
        among
      />
    ) : (
      <span class="block size-[1em] [&>svg]:size-full">
        <Icon name={isIconName(choice.glyph) ? choice.glyph : "search"} />
      </span>
    )}
  </span>
);
