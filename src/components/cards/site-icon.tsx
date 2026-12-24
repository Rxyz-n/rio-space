import { useState } from "preact/hooks";

import { Icon, isIconName } from "@/components/ui/icon";
import { useImage } from "@/hooks/use-image";
import { brandById, brandOf } from "@/model/brands";
import type { LogoColor, Site } from "@/model/types";
import { imageUrl } from "@/services/images";
import { faviconUrl } from "@/services/platform";
import { clsx, isImageUrl, safeUrl } from "@/utils";
import { BrandMark } from "./brand-mark";

export function siteTitle({ title, url: address }: Site) {
  if (title) return title;
  const url = safeUrl(address);
  return url
    ? (brandOf(url)?.name ??
        (new URL(url).hostname.replace(/^www\./, "") || url))
    : "No address";
}

/** Brand whose logo a site shows: the chosen one, or its own unless it has another icon. */
export const siteBrand = ({ icon, logo, image, glyph, url }: Site) =>
  logo
    ? brandById(logo)
    : icon.trim() || image || glyph
      ? null
      : brandOf(safeUrl(url));

/** Picture of a site without a logo: its own, or the website's icon. "" when it shows text or an emoji. */
export function siteImage({ icon, image, glyph, url }: Site) {
  if (image) return imageUrl(image);
  if (glyph) return "";
  const custom = icon.trim();
  if (custom) return isImageUrl(custom) ? custom : "";
  return faviconUrl(safeUrl(url));
}

interface Props {
  site: Site;
  color: LogoColor;
  /** Next to others: takes the same room as a logo, on a gray tile among tiles. */
  among?: boolean;
}

/** The icon of a site, 1em tall. */
export function SiteIcon({ site, color, among }: Props) {
  const custom = site.icon.trim();
  const brand = siteBrand(site);
  // Draws again once an image from the computer is loaded.
  useImage(site.image);
  const image = siteImage(site);
  /** The address that couldn't be loaded. */
  const [failed, setFailed] = useState("");
  if (brand) return <BrandMark brand={brand} color={color} />;
  const icon =
    image && image !== failed ? (
      <img
        class="size-[1em] object-contain"
        src={image}
        alt=""
        draggable={false}
        onError={() => setFailed(image)}
      />
    ) : (
      <span class="card-accent [&>svg]:size-[1em]">
        {isIconName(site.glyph) ? (
          <Icon name={site.glyph} />
        ) : (
          // Spread, because an emoji can be longer than title[0].
          (!isImageUrl(custom) && custom) ||
          [...siteTitle(site)][0].toUpperCase()
        )}
      </span>
    );
  if (!among) return icon;
  // An image made for this card needs no tile.
  if (site.image && image && image !== failed)
    return (
      <span
        class={clsx(
          "grid size-[1em] place-items-center overflow-clip",
          color === "tiles" && "rounded-[24%]",
        )}
      >
        <img
          class={clsx(
            "object-contain",
            color === "tiles" ? "size-full" : "size-[var(--mark,0.8em)]",
          )}
          src={image}
          alt=""
          draggable={false}
          onError={() => setFailed(image)}
        />
      </span>
    );
  return (
    <span
      class={clsx(
        "grid size-[1em] place-items-center overflow-clip leading-none whitespace-nowrap",
        color === "tiles" && "rounded-[24%] bg-current/(--soft)",
      )}
    >
      <span
        class={clsx(
          "grid place-items-center",
          color === "tiles"
            ? "text-[0.6em]"
            : "text-[length:var(--mark,0.8em)]",
        )}
      >
        {icon}
      </span>
    </span>
  );
}
