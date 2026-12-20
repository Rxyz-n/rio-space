import { Icon } from "@/components/ui/icon";
import { logoUrl } from "@/model/search";
import { clsx } from "@/utils";

interface Props {
  icon: string;
  /** Its size and color. */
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
      src={logoUrl(icon)}
      alt=""
      draggable={false}
    />
  );
