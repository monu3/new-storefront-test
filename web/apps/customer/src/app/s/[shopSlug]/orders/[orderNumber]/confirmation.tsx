'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import { Badge, cn } from '@store-app/ui';

/** Mirrors the shape of the order the checkout endpoint returns. */
interface PlacedOrder {
  orderNumber: string;
  status: string;
  paymentMethod: string;
  totalDisplay: string;
  paymentInstructions?: string | null;
  deliveryCity?: string | null;
  lines: Array<{
    productName: string;
    variantName?: string | null;
    quantity: number;
    lineTotalMinor: number;
  }>;
}

/** "PENDING" is a database enum; "Awaiting confirmation" is what a customer reads. */
function humanStatus(status: string): string {
  return (
    {
      PENDING: 'Awaiting confirmation',
      ACCEPTED: 'Confirmed',
      PROCESSING: 'Being packed',
      SHIPPED: 'On its way',
      DELIVERED: 'Delivered',
      CANCELLED: 'Cancelled',
    }[status] ?? status
  );
}

/** Order status badge with a tone that matches where the order is. */
function OrderStatusBadge({ status }: { status: string }) {
  const tone: Record<string, string> = {
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    ACCEPTED: 'bg-orange-50 text-orange-700 border-orange-200',
    PROCESSING: 'bg-sky-50 text-sky-700 border-sky-200',
    SHIPPED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    DELIVERED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    CANCELLED: 'bg-red-50 text-red-700 border-red-200',
  };
  return (
    <Badge
      className={cn(
        'rounded-lg border px-3 py-1 text-xs font-medium',
        tone[status] ?? 'bg-muted text-muted-foreground border-border',
      )}
    >
      {humanStatus(status)}
    </Badge>
  );
}

/**
 * Order confirmation.
 *
 * <p><b>Rendered from what the order response already returned</b>, not from a follow-up fetch. The
 * checkout endpoint hands back the whole placed order, so re-requesting it would be a second round
 * trip to learn something already in hand — and, worse, it would need an endpoint that works for a
 * guest.
 *
 * <p>That last point is why this exists rather than reusing the account's order detail. Guest
 * checkout is permitted (D50) and is the common case on a storefront, so the customer who just paid
 * has no session and no {@code /api/v1/customer/...} access. Routing them to an authenticated page
 * showed an empty shell after a successful purchase, which reads as a failed order.
 *
 * <p>The order is kept in sessionStorage so a reload still renders the summary. A customer
 * reloading their confirmation is ordinary, and losing it to a blank page would be absurd.
 */
export function OrderConfirmation({
  shopSlug,
  orderNumber,
  fallback,
}: {
  shopSlug: string;
  orderNumber: string;
  /** Passed straight from the checkout response, so the common path needs no storage at all. */
  fallback?: PlacedOrder | null;
}) {
  const storageKey = `order:${shopSlug}:${orderNumber}`;
  const [order, setOrder] = useState<PlacedOrder | null>(fallback ?? null);

  useEffect(() => {
    if (fallback) {
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(fallback));
      } catch {
        // Private browsing or a full quota. The confirmation still renders from `fallback`, so
        // only a reload would be lost — not worth failing the page over.
      }
      return;
    }
    try {
      const stored = sessionStorage.getItem(storageKey);
      if (stored) setOrder(JSON.parse(stored) as PlacedOrder);
    } catch {
      // Unreadable storage: fall through to the state below.
    }
  }, [fallback, storageKey]);

  if (!order) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Order {orderNumber}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We have your order. Sign in to see its full history and track it over time.
        </p>
        <div className="mt-6 flex justify-center gap-4 text-sm">
          <Link href={`/s/${shopSlug}`} className="underline underline-offset-4">
            Back to the shop
          </Link>
          <Link href="/account/orders" className="underline underline-offset-4">
            My orders
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      {/* ------------------------------------------------------------ header */}
      <div className="rounded-lg border border-primary/30 bg-primary/5 p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Thank you — your order is placed</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Order <strong>{order.orderNumber}</strong> · {order.totalDisplay}
            </p>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>
        <p className="mt-3 text-sm">
          {humanStatus(order.status)}. Keep this number for any question about this delivery.
        </p>
        {order.deliveryCity ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Delivery to <strong>{order.deliveryCity}</strong>.
          </p>
        ) : null}
        {order.paymentInstructions ? (
          <p className="mt-3 text-sm text-muted-foreground">{order.paymentInstructions}</p>
        ) : null}
      </div>

      {/* ------------------------------------------------------------ items */}
      <h2 className="mt-10 text-sm font-medium text-muted-foreground">What you ordered</h2>
      <ul className="mt-2 divide-y divide-border rounded-lg border">
        {order.lines.map((line) => (
          <li key={`${line.variantName}-${line.productName}`} className="flex gap-4 p-4 text-sm">
            <span className="min-w-0 flex-1">
              <p className="font-medium">{line.productName}</p>
              {line.variantName ? (
                <p className="mt-0.5 text-xs text-muted-foreground">{line.variantName}</p>
              ) : null}
              <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                ×{line.quantity}
              </p>
            </span>
            <span className="shrink-0 font-medium tabular-nums">
              Rs. {(line.lineTotalMinor / 100).toLocaleString('en-NP', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </li>
        ))}
        <li className="flex justify-between p-4 text-base font-bold border-t border-border">
          <span>Total</span>
          <span>{order.totalDisplay}</span>
        </li>
      </ul>

      {/* ------------------------------------------------------------ actions */}
      <div className="mt-8 flex flex-wrap gap-3 text-sm">
        <Link
          href={`/s/${shopSlug}`}
          className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Continue shopping
        </Link>
        <Link href="/account/orders" className="underline underline-offset-4">
          View my orders
        </Link>
      </div>
    </main>
  );
}