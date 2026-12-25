import type { ComponentChildren } from "preact";

import { useImageFailed } from "@/hooks/use-image-failed";

interface Props {
  src: string;
  loading: "lazy" | "eager";
  /** Shown instead when it can't be loaded, e.g. offline. */
  children: ComponentChildren;
}

/** A picture from the web, filling its box. */
export function WebImage({ src, loading, children }: Props) {
  const [failed, setFailed] = useImageFailed();
  if (!src || failed === src) return <>{children}</>;
  return (
    <img
      class="absolute inset-0 size-full object-cover"
      src={src}
      alt=""
      loading={loading}
      referrerpolicy="no-referrer"
      onError={() => setFailed(src)}
    />
  );
}
