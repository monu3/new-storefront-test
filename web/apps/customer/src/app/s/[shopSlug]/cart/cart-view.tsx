'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import { useCart } from '@store-app/state';
import { ProductPlaceholder, SafeImage } from '@store-app/theme-engine';

/**
 * The cart, and the first step of checkout.
 *
 * <p>Totals are computed from the cached prices so the page renders instantly, but they are
 * explicitly labelled as an estimate and re-quoted on the checkout screen. The server is the only
 * authority on what something costs (D49: the parts must sum exactly to the total, tax is charged
 * on the post-discount amount, and an inclusive tax rule must not be added twice). Showing a
 * client-side total as though it were final is how a customer reaches checkout and finds a
 * different number, and stops trusting the shop.
 *
 * <p>A cart belongs to one shop. Two shops cannot be one order, so adding from a second shop
 * replaces the basket rather than silently mixing vendors — the cart store enforces that, and this
 * page says so plainly rather than appearing to lose the customer's items.
 */
export function CartView({ shopSlug }: { shopSlug: string }) {
  const { lines, activeShopSlug, setQuantity, remove, clear, subtotalMinor } = useCart();
  const [cleared, setCleared] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  // The basket lives in localStorage, which the server render cannot see. Rendering it before
  // mount showed "Your cart is empty" for a frame to a customer with a full cart, and made the
  // server and client HTML disagree.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6" aria-busy="true">
        <div className="h-8 w-40 animate-pulse rounded bg-muted" />
        <div className="mt-6 h-32 animate-pulse rounded-[var(--radius,0.75rem)] bg-muted" />
      </main>
    );
  }

  // The cart is persisted, so it can hold another shop's lines. A customer following a link to
  // this shop's cart should see their basket, not an empty page — and should be told plainly if it
  // belongs somewhere else.
  if (lines.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-primary/10 text-primary">
          <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
            <path d="M3 6h18" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
        </div>
        <h1 className="mt-5 text-2xl font-semibold">{cleared ? 'Cart emptied' : 'Your cart is empty'}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Find something you like and it will show up here.
        </p>
        <Link
          href={`/s/${shopSlug}`}
          className="mt-6 inline-flex h-11 items-center rounded-[var(--radius,0.5rem)] bg-primary px-6 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Continue shopping
        </Link>
      </main>
    );
  }

  const shop = activeShopSlug ?? lines[0]?.shopSlug ?? shopSlug;
  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Your cart</h1>
        <p className="text-sm text-muted-foreground">
          {itemCount} item{itemCount === 1 ? '' : 's'}
        </p>
      </div>

      {shop !== shopSlug ? (
        <p role="status" className="mt-3 rounded-[var(--radius,0.5rem)] border border-border bg-muted/50 px-3 py-2 text-sm">
          You have items from another shop.{' '}
          <Link href={`/s/${shop}/cart`} className="underline underline-offset-4">
            Go to that cart
          </Link>{' '}
          to check out — an order can only be placed with one shop at a time.
        </p>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
        <ul className="divide-y divide-border rounded-[var(--radius,0.75rem)] border border-border bg-card">
          {lines.map((line) => (
            <li key={line.variantId} className="flex gap-3 p-4 sm:gap-4">
              <Link
                href={`/s/${line.shopSlug}`}
                className="size-20 shrink-0 overflow-hidden rounded-[var(--radius,0.5rem)] bg-muted"
                tabIndex={-1}
                aria-hidden
              >
                <SafeImage
                  src={line.imageUrl}
                  alt=""
                  className="h-full w-full object-cover"
                  fallback={<ProductPlaceholder name={line.name} size="sm" />}
                />
              </Link>

              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="line-clamp-2 font-medium leading-snug">{line.name}</p>
                    {line.variantName ? (
                      <p className="mt-0.5 text-xs text-muted-foreground">{line.variantName}</p>
                    ) : null}
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      {rupees(line.unitPriceMinor)} each
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${line.name}`}
                    title="Remove"
                    className="-mr-1 -mt-1 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    onClick={() => remove(line.variantId)}
                  >
                    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
                      <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="mt-auto flex items-center justify-between gap-3">
                  <div className="flex h-9 items-center rounded-[var(--radius,0.5rem)] border border-border">
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${line.name}`}
                      disabled={line.quantity <= 1}
                      className="h-full px-3 disabled:opacity-40"
                      onClick={() => setQuantity(line.variantId, Math.max(1, line.quantity - 1))}
                    >
                      −
                    </button>
                    <span className="min-w-7 text-center text-sm tabular-nums">{line.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Increase quantity of ${line.name}`}
                      disabled={line.quantity >= 99}
                      className="h-full px-3 disabled:opacity-40"
                      onClick={() => setQuantity(line.variantId, line.quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                  <span className="text-sm font-semibold tabular-nums">
                    {rupees(line.unitPriceMinor * line.quantity)}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="rounded-[var(--radius,0.75rem)] border border-border bg-card p-5 lg:sticky lg:top-[calc(var(--shop-header-offset,0px)+6rem)]">
          <h2 className="font-semibold">Order summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="tabular-nums">{rupees(subtotalMinor())}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Delivery &amp; tax</dt>
              <dd className="text-muted-foreground">At checkout</dd>
            </div>
          </dl>
          <div className="mt-4 flex items-baseline justify-between border-t border-border pt-4">
            <span className="font-medium">Estimated total</span>
            <span className="text-xl font-semibold tabular-nums">{rupees(subtotalMinor())}</span>
          </div>
          <Link
            href={`/s/${shop}/checkout`}
            className="mt-5 flex h-12 w-full items-center justify-center rounded-[var(--radius,0.5rem)] bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go to checkout
          </Link>
          <Link
            href={`/s/${shop}`}
            className="mt-3 block text-center text-sm text-muted-foreground hover:text-foreground"
          >
            Continue shopping
          </Link>

          <div className="mt-5 border-t border-border pt-4 text-center">
            {/* Two steps, because one stray tap here threw away the whole basket. */}
            {confirmClear ? (
              <p className="text-sm">
                Remove everything?{' '}
                <button
                  type="button"
                  className="font-medium text-destructive underline underline-offset-4"
                  onClick={() => {
                    clear();
                    setCleared(true);
                    setConfirmClear(false);
                  }}
                >
                  Yes, empty it
                </button>{' '}
                ·{' '}
                <button type="button" className="underline underline-offset-4" onClick={() => setConfirmClear(false)}>
                  Keep
                </button>
              </p>
            ) : (
              <button
                type="button"
                className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
                onClick={() => setConfirmClear(true)}
              >
                Empty the cart
              </button>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}

/** Minor units to a rupee string. */
function rupees(minor: number): string {
  return `Rs. ${(minor / 100).toLocaleString('en-NP', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
