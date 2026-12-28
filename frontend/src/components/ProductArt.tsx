import type { CSSProperties } from "react";
import { assetUrl } from "@/lib/format";

interface ProductArtProps {
  emoji: string;
  color: string;
  image?: string | null;
  alt?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/** Shows the toy photo when one was uploaded, otherwise a playful emoji illustration. */
export function ProductArt({ emoji, color, image, alt = "", size = "md", className = "" }: ProductArtProps) {
  return (
    <div className={`art art-${size} ${className}`} style={{ "--art-color": color } as CSSProperties}>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={assetUrl(image)} alt={alt} loading="lazy" />
      ) : (
        <>
          <span className="art-dot art-dot-1" aria-hidden />
          <span className="art-dot art-dot-2" aria-hidden />
          <span className="art-dot art-dot-3" aria-hidden />
          <span className="art-emoji" role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={!alt}>
            {emoji}
          </span>
        </>
      )}
    </div>
  );
}
