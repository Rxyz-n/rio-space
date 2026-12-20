import { Icon } from "@/components/ui/icon";
import type { SearchIcon } from "@/model/types";
import { clsx } from "@/utils";

/** Addresses of the logos, by path. Their file name is their SearchIcon. */
const LOGOS = import.meta.glob<string>("../../assets/brand-logos/*.svg", {
  eager: true,
  query: "?url",
  import: "default",
});

interface Props {
  icon: SearchIcon;
  /** Its size. */
  class: string;
}

/** The icon of a search box. The magnifier takes the text color. */
export const SearchLogo = ({ icon, class: size }: Props) =>
  icon === "magnifier" ? (
    <span class={clsx("block [&>svg]:size-full", size)}>
      <Icon name="search" />
    </span>
  ) : (
    <img
      class={clsx("block object-contain", size)}
      src={LOGOS[`../../assets/brand-logos/${icon}.svg`]}
      alt=""
      draggable={false}
    />
  );
