import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { CatalogProductImage } from '../../types/catalog';

interface Props {
  images?: CatalogProductImage[];
  imageUrl?: string | null;
  coverImageUrl?: string | null;
  alt: string;
  aspectClass?: string;
  thumbnailPosition?: 'bottom' | 'side';
}

export function ProductImageGallery({
  images = [],
  imageUrl,
  coverImageUrl,
  alt,
  aspectClass = 'aspect-square',
  thumbnailPosition = 'bottom',
}: Props) {
  const gallery = useMemo(() => {
    const rows = images.length
      ? [...images].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      : [];
    if (!rows.length) {
      const fallback = imageUrl || coverImageUrl;
      return fallback ? [{ url: fallback, caption: null, isPrimary: true }] : [];
    }
    return rows;
  }, [images, imageUrl, coverImageUrl]);

  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const active = gallery[activeIndex] || gallery[0];

  useEffect(() => {
    setActiveIndex(0);
  }, [gallery]);

  const goPrev = () => setActiveIndex((i) => (i <= 0 ? gallery.length - 1 : i - 1));
  const goNext = () => setActiveIndex((i) => (i >= gallery.length - 1 ? 0 : i + 1));

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current == null || gallery.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    if (Math.abs(delta) > 40) {
      if (delta < 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  if (!active) {
    return (
      <div className={`w-full ${aspectClass} bg-gradient-to-br from-stone-100 to-stone-200 rounded-2xl flex flex-col items-center justify-center text-stone-400 p-8 text-center`}>
        <div className="w-16 h-16 rounded-2xl bg-white/60 flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-stone-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
        </div>
        <p className="text-sm font-medium text-stone-500">Immagine non disponibile</p>
      </div>
    );
  }

  const mainImage = (
    <div
      className={`relative w-full ${aspectClass} bg-slate-100 rounded-2xl overflow-hidden group`}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <img src={active.url} alt={active.caption || alt} loading="lazy" className="w-full h-full object-cover" />
      {gallery.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/90 shadow opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Immagine precedente"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={goNext}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/90 shadow opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Immagine successiva"
          >
            <ChevronRight size={18} />
          </button>
          <div className="absolute bottom-3 right-3 px-2 py-1 rounded-full bg-black/50 text-white text-xs">
            {activeIndex + 1} / {gallery.length}
          </div>
        </>
      )}
      {active.caption && (
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4 text-white text-sm">
          {active.caption}
        </div>
      )}
    </div>
  );

  const thumbnails = gallery.length > 1 && (
    <div className={`flex gap-2 ${thumbnailPosition === 'side' ? 'flex-col' : 'flex-row overflow-x-auto pb-1'}`}>
      {gallery.map((img, idx) => (
        <button
          key={`${img.url}-${idx}`}
          type="button"
          onClick={() => setActiveIndex(idx)}
          className={`shrink-0 rounded-lg overflow-hidden border-2 transition-colors ${
            idx === activeIndex ? 'border-slate-900' : 'border-transparent opacity-70 hover:opacity-100'
          } ${thumbnailPosition === 'side' ? 'w-16 h-16' : 'w-14 h-14'}`}
        >
          <img src={img.url} alt="" loading="lazy" className="w-full h-full object-cover" />
        </button>
      ))}
    </div>
  );

  if (thumbnailPosition === 'side') {
    return (
      <div className="flex gap-3">
        {thumbnails}
        <div className="flex-1 min-w-0">{mainImage}</div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {mainImage}
      {thumbnails}
    </div>
  );
}
