"use client";

import { useState } from "react";
import { ProductArt } from "./ProductArt";

interface ProductGalleryProps {
  name: string;
  emoji: string;
  color: string;
  images: string[];
}

export function ProductGallery({ name, emoji, color, images }: ProductGalleryProps) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? null;

  return (
    <div className="gallery">
      <ProductArt emoji={emoji} color={color} image={current} alt={name} size="lg" className="gallery-main" />
      {images.length > 1 && (
        <div className="gallery-thumbs">
          {images.map((img, i) => (
            <button
              key={img}
              type="button"
              className={`gallery-thumb${i === active ? " active" : ""}`}
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
            >
              <ProductArt emoji={emoji} color={color} image={img} size="sm" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
