import { Icon, isIconName } from "@/components/ui/icon";
import { useImage } from "@/hooks/use-image";
import { useImageFailed } from "@/hooks/use-image-failed";
import { brandById, brandOf } from "@/model/brands";
import type { LogoColor, Site } from "@/model/types";
import { imageUrl } from "@/services/images";
import { clsx, isImageUrl, safeUrl } from "@/utils";
import { BrandMark } from "./brand-mark";

/** The address as short as it can be read: "example.com". */
export function siteHost({ url: address }: Site) {
  const url = safeUrl(address);
  return url && (new URL(url).hostname.replace(/^www\./, "") || url);
}

export const siteTitle = (site: Site) =>
  site.title ||
  brandOf(safeUrl(site.url))?.name ||
  siteHost(site) ||
  "No address";

/** Brand whose logo a site shows: the chosen one, or its own unless it has another icon. */
export const siteBrand = ({ icon, logo, image, glyph, url }: Site) =>
  logo
    ? brandById(logo)
    : icon.trim() || image || glyph
      ? null
      : brandOf(safeUrl(url));

/** The picture chosen for a site. "" when it shows a logo, text or an emoji. */
export function siteImage({ icon, image }: Site) {
  if (image) return imageUrl(image);
  const custom = icon.trim();
  return isImageUrl(custom) ? custom : "";
}

interface Props {
  site: Site;
  color: LogoColor;
  /** Next to others: takes the same room as a logo. */
  among?: boolean;
}

/** The icon of a site, 1em tall. */
export function SiteIcon({ site, color, among }: Props) {
  const custom = site.icon.trim();
  const brand = siteBrand(site);
  // Draws again once an image from the computer is loaded.
  useImage(site.image);
  const image = siteImage(site);
  const [failed, setFailed] = useImageFailed();
  if (brand) return <BrandMark brand={brand} color={color} />;
  const shown = image !== "" && image !== failed;
  const picture = (size: string) => (
    <img
      class={clsx("object-contain", size)}
      src={image}
      alt=""
      draggable={false}
      onError={() => setFailed(image)}
    />
  );
  // An image made for this card fills a tile.
  if (among && site.image && shown)
    return (
      <span
        class={clsx(
          "grid size-[1em] place-items-center overflow-clip",
          color === "tiles" && "rounded-[24%]",
        )}
      >
        {picture(color === "tiles" ? "size-full" : "size-[0.8em]")}
      </span>
    );
  const blank = !custom && !site.title && !site.url;
  const icon = shown ? (
    picture("size-[1em]")
  ) : (
    <span class="card-accent [&>svg]:size-[1em]">
      {isIconName(site.glyph) || blank ? (
        <Icon name={isIconName(site.glyph) ? site.glyph : "link"} />
      ) : (
        // Spread, because an emoji can be longer than title[0].
        (!isImageUrl(custom) && custom) || [...siteTitle(site)][0].toUpperCase()
      )}
    </span>
  );
  if (!among) return icon;
  return (
    <span class="grid size-[1em] place-items-center overflow-clip leading-none whitespace-nowrap">
      <span class="grid place-items-center text-[0.8em]">{icon}</span>
    </span>
  );
}
