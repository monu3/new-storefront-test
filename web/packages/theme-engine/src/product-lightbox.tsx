'use client';

import { useState } from 'react';

import { SafeImage } from './safe-image';

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

/**
 * A full-screen lightbox for viewing product images larger.
 *
 * <p>Opened by clicking the hero image on a product page. Shows one image at a time with a close
 * button. The `z-50` keeps it above the header, and `inset-0 fixed` makes it a true overlay that
 * scrolls the page behind it rather than pushing content around.
 *
 * <p>No dependencies beyond React and lucide icons — deliberate, because this component is shared
 * between the theme engine's renderer and any page that wants a lightbox.
 */
export function ProductLightbox({
  images,
  initialIndex = 0,
  onClose,
}: {
  images: Array<{ src: string; alt: string }>;
  initialIndex?: number;
  onClose?: () => void;
}) {
  const [index, setIndex] = useState(initialIndex);
  const [open, setOpen] = useState(true);

  const image = images[index];

  if (!open || !image) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background/95 backdrop-blur-sm p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Product image"
    >
      {/* Close button top-right */}
      <button
        type="button"
        onClick={() => { setOpen(false); onClose?.(); }}
        className="absolute right-6 top-6 z-10 rounded-full bg-foreground/10 p-2 text-foreground hover:bg-foreground/20 transition-colors"
        aria-label="Close image"
      >
        <CloseIcon />
      </button>

      {/* Image */}
      <div className="flex flex-col items-center justify-center gap-4 max-h-full overflow-y-auto">
        <SafeImage
          src={image.src}
          alt={image.alt}
          className="max-h-[70vh] max-w-[80vw] rounded-[var(--radius,0.75rem)] object-contain shadow-2xl"
          loading="eager"
        />
        <p className="text-sm text-muted-foreground">
          {index + 1} of {images.length}
        </p>
      </div>

      {/* Prev/next when there is more than one image */}
      {images.length > 1 && (
        <div className="flex justify-between w-full max-w-[80vw] px-4">
          <button
            type="button"
            onClick={() => setIndex((i) => (i === 0 ? images.length - 1 : i - 1))}
            disabled={false}
            className="rounded-full bg-foreground/10 p-3 text-foreground hover:bg-foreground/20 transition-colors"
            aria-label="Previous image"
          >
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setIndex((i) => (i === images.length - 1 ? 0 : i + 1))}
            className="rounded-full bg-foreground/10 p-3 text-foreground hover:bg-foreground/20 transition-colors"
            aria-label="Next image"
          >
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 19 19 12 12 5" />
            </svg>
          </button>
        </div>
      )}

      {/* Click backdrop to close */}
      <button
        type="button"
        onClick={() => { setOpen(false); onClose?.(); }}
        className="fixed inset-0 z-0"
        aria-hidden="true"
      />
    </div>
  );
}