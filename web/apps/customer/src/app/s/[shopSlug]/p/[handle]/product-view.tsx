'use client';

import Link from 'next/link';
import { useState } from 'react';

import { useCart } from '@store-app/state';
import { ProductLightbox, ProductPlaceholder, SafeImage } from '@store-app/theme-engine';

import { rupees } from '@/lib/storefront';
import type { ProductDetail } from '@/lib/storefront';

/**
 * A single product, and the page where a customer actually decides to buy.
 *
 * <p>The add-to-cart button is a client island inside a server-rendered page: the product, price and
 * variants arrive as HTML (D1, so the page is indexable and a WhatsApp link previews it), and only
 * the quantity picker and the button need interactivity.
 *
 * <p>Cart state lives in Zustand, persisted to `localStorage`. Nothing is trusted: the price shown
 * here is a cached convenience and checkout re-quotes server-side, because a price held in a
 * browser is a price anybody can edit.
 */
export function ProductView({ product }: { product: ProductDetail }) {
  const shopSlug = product.shopSlug;

  // D38: a product always has at least one variant, and the variant is what carries price and
  // stock. Defaulting to the first *active* one means the page never renders unbuyable.
  const buyable = product.variants.filter((v) => v.active);
  const [variantId, setVariantId] = useState<string>(buyable[0]?.id ?? '');
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const selected = product.variants.find((v) => v.id === variantId);
  const canBuy = Boolean(selected);

  function addToCart() {
    if (!selected) return;
    useCart.getState().add(
      {
        variantId: selected.id,
        productId: product.id,
        shopSlug,
        name: product.name,
        variantName: selected.name,
        imageUrl: selected.imageUrl ?? product.imageUrl ?? undefined,
        unitPriceMinor: selected.price,
      },
      quantity,
    );
    setAdded(true);
    // Cleared rather than left up: a button that permanently reads "Added" stops answering the
    // question it exists to answer, which is "did my click land?".
    setTimeout(() => setAdded(false), 2500);
  }

  // The gallery: the product's own images, with the cover first and no duplicates. A variant's
  // picture leads when one is chosen, because that is the thing being bought.
  const gallery = Array.from(
    new Set([selected?.imageUrl, product.imageUrl, ...product.images].filter((u): u is string => Boolean(u))),
  );
  const [imageIndex, setImageIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const hero = gallery[Math.min(imageIndex, gallery.length - 1)];

  const lightboxImages = gallery.map((src) => ({
    src,
    alt: product.name,
  }));

  const price = selected?.price ?? product.price;
  const compareAt = selected?.compareAt ?? product.compareAt ?? null;
  const percentOff = compareAt && compareAt > price ? Math.round((1 - price / compareAt) * 100) : 0;

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        <Link href={`/s/${shopSlug}`} className="hover:text-foreground">
          {product.shopName}
        </Link>
        {product.categoryLabel ? (
          <>
            <span aria-hidden>/</span>
            <Link
              href={`/s/${shopSlug}/c/${product.category.toLowerCase()}`}
              className="hover:text-foreground"
            >
              {product.categoryLabel}
            </Link>
          </>
        ) : null}
        <span aria-hidden>/</span>
        <span className="truncate text-foreground" aria-current="page">
          {product.name}
        </span>
      </nav>

      <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
        {/* ------------------------------------------------------------ gallery */}
        <div className="space-y-3">
          <div className="aspect-square overflow-hidden rounded-[var(--radius,0.75rem)] border border-border bg-muted cursor-pointer hover:ring-2 hover:ring-ring transition-colors">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label={`View ${product.name} larger`}
              className="absolute inset-0 p-1 opacity-0 hover:opacity-100 transition-opacity"
            >
              <span className="sr-only">Open image lightbox</span>
            </button>
            <SafeImage
              key={hero ?? 'none'}
              src={hero}
              alt={product.name}
              loading="eager"
              className="h-full w-full object-cover"
              fallback={<ProductPlaceholder name={product.name} size="lg" />}
            />
          </div>
          {gallery.length > 1 ? (
            <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="More photos">
              {gallery.map((url, i) => (
                <li key={url} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setImageIndex(i)}
                    aria-label={`Photo ${i + 1} of ${gallery.length}`}
                    aria-pressed={i === imageIndex}
                    className={`size-16 overflow-hidden rounded-md border-2 transition-colors ${
                      i === imageIndex ? 'border-primary' : 'border-transparent hover:border-border'
                    }`}
                  >
                    <SafeImage src={url} alt="" className="h-full w-full object-cover" fallbackLabel="" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {/* ------------------------------------------------------------ details */}
        <div className="md:pt-2">
          {product.categoryLabel ? (
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
              {product.categoryLabel}
            </p>
          ) : null}
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{product.name}</h1>
          {product.shortDescription ? (
            <p className="mt-2 text-muted-foreground">{product.shortDescription}</p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className="text-3xl font-semibold tabular-nums">{rupees(price)}</span>
            {percentOff > 0 && compareAt ? (
              <>
                <span className="text-base text-muted-foreground line-through tabular-nums">
                  {rupees(compareAt)}
                </span>
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                  {percentOff}% off
                </span>
              </>
            ) : null}
          </div>

          {buyable.length > 1 ? (
            <fieldset className="mt-6">
              <legend className="text-sm font-medium">
                Option: <span className="font-normal text-muted-foreground">{selected?.name}</span>
              </legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {buyable.map((v) => (
                  <label
                    key={v.id}
                    className={`cursor-pointer rounded-[var(--radius,0.5rem)] border px-4 py-2 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
                      v.id === variantId
                        ? 'border-primary bg-primary/5 font-medium text-foreground'
                        : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground'
                    }`}
                  >
                    <input
                      type="radio"
                      name="variant"
                      value={v.id}
                      checked={v.id === variantId}
                      onChange={() => {
                        setVariantId(v.id);
                        setImageIndex(0);
                      }}
                      className="sr-only"
                    />
                    {v.name}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          <div className="mt-6 flex items-stretch gap-3">
            <div className="flex items-center rounded-[var(--radius,0.5rem)] border border-border">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                className="h-full px-3.5 text-lg disabled:opacity-40"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                −
              </button>
              <span className="min-w-8 text-center text-sm tabular-nums" aria-live="polite">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={quantity >= 99}
                className="h-full px-3.5 text-lg disabled:opacity-40"
                onClick={() => setQuantity((q) => Math.min(99, q + 1))}
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={addToCart}
              disabled={!canBuy}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-[var(--radius,0.5rem)] bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50 sm:flex-none sm:min-w-48"
            >
              {!canBuy ? 'Unavailable' : added ? '✓ Added to cart' : 'Add to cart'}
            </button>
          </div>

          <div aria-live="polite">
            {added ? (
              <div
                role="status"
                className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius,0.5rem)] border border-border bg-card px-4 py-3 text-sm"
              >
                <span>
                  {quantity} × {product.name} added to your cart.
                </span>
                <Link
                  href={`/s/${shopSlug}/cart`}
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  View cart &amp; check out →
                </Link>
              </div>
            ) : null}
          </div>

          <p className="mt-6 text-sm text-muted-foreground">
            Sold by{' '}
            <Link href={`/s/${shopSlug}`} className="font-medium text-foreground hover:underline">
              {product.shopName}
            </Link>
          </p>

          {product.description ? (
            <section className="mt-8 border-t border-border pt-6">
              <h2 className="text-sm font-semibold">About this product</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {product.description}
              </p>
            </section>
          ) : null}
        </div>
      </div>

      {product.related.length > 0 ? (
        <section className="mt-14">
          <h2 className="mb-4 text-lg font-semibold">You might also like</h2>
          <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {product.related.slice(0, 4).map((p) => (
              <li key={p.id}>
                <Link
                  href={`/s/${shopSlug}/p/${p.slug}`}
                  className="group block overflow-hidden rounded-[var(--radius,0.75rem)] border border-border bg-card transition-shadow hover:shadow-md"
                >
                  <div className="aspect-square overflow-hidden bg-muted">
                    <SafeImage
                      src={p.imageUrl}
                      alt={p.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      fallback={<ProductPlaceholder name={p.name} />}
                    />
                  </div>
                  <div className="p-3">
                    <p className="line-clamp-2 text-sm font-medium leading-snug">{p.name}</p>
                    <p className="mt-1 text-sm font-semibold tabular-nums">{rupees(p.price)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {lightboxOpen && hero ? (
        <ProductLightbox
          images={lightboxImages}
          initialIndex={imageIndex}
          onClose={() => setLightboxOpen(false)}
        />
      ) : null}
    </main>
  );
}
