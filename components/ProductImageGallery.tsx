"use client";

import Image from "next/image";
import { useState } from "react";

export function ProductImageGallery({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selectedImage = images[selectedIndex] ?? images[0];

  return (
    <div className="space-y-3">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-zinc-100">
        {selectedImage ? (
          <Image
            src={selectedImage}
            alt={title}
            fill
            priority={selectedIndex === 0}
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        ) : null}
        {images.length > 1 && <>
          <button type="button" aria-label="Previous product photo" onClick={() => setSelectedIndex((i) => (i - 1 + images.length) % images.length)} className="absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-2xl shadow">‹</button>
          <button type="button" aria-label="Next product photo" onClick={() => setSelectedIndex((i) => (i + 1) % images.length)} className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-2xl shadow">›</button>
          <span className="absolute bottom-3 right-3 rounded-full bg-black/70 px-3 py-1 text-xs font-medium text-white">{selectedIndex + 1} / {images.length}</span>
        </>}
      </div>
      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-3">
          {images.map((img, index) => (
            <button
              key={`${index}-${img}`}
              type="button"
              aria-label={`View ${title} image ${index + 1} of ${images.length}`}
              aria-pressed={selectedIndex === index}
              onClick={() => setSelectedIndex(index)}
              className={`relative aspect-square w-full cursor-pointer overflow-hidden rounded-md bg-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${selectedIndex === index ? "ring-2 ring-brand-600 ring-offset-2" : "hover:ring-2 hover:ring-zinc-300"}`}
            >
              <Image
                src={img}
                alt=""
                fill
                sizes="(min-width: 1280px) 148px, (min-width: 1024px) 12vw, 25vw"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
