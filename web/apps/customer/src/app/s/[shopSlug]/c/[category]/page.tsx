import type { Metadata } from 'next';
import Link from 'next/link';

import { ProductPlaceholder, SafeImage } from '@store-app/theme-engine';

import { getCategories, getProducts, rupees } from '@/lib/storefront';
import { ShopChrome } from '@/app/s/[shopSlug]/shop-chrome';

/**
 * A category listing (D1).
 *
 * <p>The handle is the enum value, slugged — `/c/rice` for `RICE` — because a category is an enum
 * constant rather than a database row (D17). An unknown or out-of-type category is refused by the
 * API, and this page turns that into a 404 rather than an empty grid that looks like an empty shop.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ shopSlug: string; category: string }>;
}): Promise<Metadata> {
  const { shopSlug, category } = await params;
  const tile = (await getCategories(shopSlug)).find(
    (c) => c.category.toLowerCase() === category.toLowerCase(),
  );
  return { title: tile ? `${tile.label} — shop` : 'Category' };
}

const PAGE_SIZE = 24;

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ shopSlug: string; category: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { shopSlug, category } = await params;
  // 1-based in the URL because that is what a person reads and shares; 0-based on the API.
  const requested = Number((await searchParams).page ?? '1');
  const page = Number.isInteger(requested) && requested > 0 ? requested : 1;
  const [categories, listing] = await Promise.all([
    getCategories(shopSlug),
    getProducts(shopSlug, category.toUpperCase(), page - 1, PAGE_SIZE),
  ]);

  const tile = categories.find((c) => c.category.toLowerCase() === category.toLowerCase());

  // A category the shop does not stock, or one outside its shop type. A 404 rather than an empty
  // page: "nothing here" and "this does not exist" are different answers and only one is true.
  if (!tile || !listing) {
    return (
      <ShopChrome shopSlug={shopSlug}>
        <main className="mx-auto max-w-3xl px-4 py-24 text-center">
          <h1 className="text-2xl font-bold">Category not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This shop does not have a &ldquo;{category}&rdquo; section.
          </p>
          <Link href={`/s/${shopSlug}`} className="mt-4 inline-block text-sm underline">
            Back to the shop
          </Link>
        </main>
      </ShopChrome>
    );
  }

  const totalPages = Math.max(1, Math.ceil(tile.count / PAGE_SIZE));
  const base = `/s/${shopSlug}/c/${tile.category.toLowerCase()}`;
  const pageHref = (n: number) => (n <= 1 ? base : `${base}?page=${n}`);
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, tile.count);

  return (
    <ShopChrome shopSlug={shopSlug}>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-sm text-muted-foreground">
          <Link href={`/s/${shopSlug}`} className="hover:text-foreground">
            {listing.shopName}
          </Link>
          <span aria-hidden>/</span>
          <span className="text-foreground" aria-current="page">{tile.label}</span>
        </nav>

        <div className="flex flex-wrap items-end justify-between gap-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{tile.label}</h1>
          <p className="text-sm text-muted-foreground">
            {tile.count === 0
              ? 'No products'
              : totalPages > 1
                ? `Showing ${first}–${last} of ${tile.count} products`
                : `${tile.count} product${tile.count === 1 ? '' : 's'}`}
          </p>
        </div>

        {/* Every category, the current one marked, as a scroller: switching aisles should not mean
            scrolling to the bottom of a page of products to find the other categories. */}
        {categories.length > 1 ? (
          <nav aria-label="Categories" className="-mx-4 mt-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <ul className="flex gap-2 pb-1 sm:flex-wrap">
              {categories.map((c) => {
                const current = c.category === tile.category;
                return (
                  <li key={c.category} className="shrink-0">
                    <Link
                      href={`/s/${shopSlug}/c/${c.category.toLowerCase()}`}
                      aria-current={current ? 'page' : undefined}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                        current
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card hover:bg-muted'
                      }`}
                    >
                      {c.label}
                      <span className={current ? 'opacity-80' : 'text-muted-foreground'}>{c.count}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        ) : null}

        {listing.products.length === 0 ? (
          <div className="mt-10 rounded-[var(--radius,0.75rem)] border border-dashed border-border p-10 text-center">
            <p className="font-medium">Nothing here yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {page > 1 ? 'There are no more products on this page.' : 'The shop has not added products to this category yet.'}
            </p>
            <Link href={page > 1 ? base : `/s/${shopSlug}`} className="mt-4 inline-block text-sm font-medium text-primary hover:underline">
              {page > 1 ? 'Back to the first page' : 'Back to the shop'}
            </Link>
          </div>
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {listing.products.map((p) => {
              const discounted = (p.compareAt ?? 0) > p.price;
              return (
                <li key={p.id}>
                  <Link
                    href={`/s/${shopSlug}/p/${p.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-[var(--radius,0.75rem)] border border-border bg-card transition-shadow hover:shadow-md"
                  >
                    <div className="aspect-square w-full overflow-hidden bg-muted">
                      <SafeImage
                        src={p.imageUrl}
                        alt={p.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        fallback={<ProductPlaceholder name={p.name} />}
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-3">
                      <h2 className="line-clamp-2 text-sm font-medium leading-snug">{p.name}</h2>
                      <div className="mt-auto flex items-baseline gap-2 pt-2">
                        <span className="text-sm font-semibold tabular-nums">{rupees(p.price)}</span>
                        {discounted && p.compareAt ? (
                          <span className="text-xs text-muted-foreground line-through tabular-nums">
                            {rupees(p.compareAt)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {totalPages > 1 ? (
          <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2 text-sm">
            {page > 1 ? (
              <Link href={pageHref(page - 1)} className="rounded-full border border-border bg-card px-4 py-2 hover:bg-muted">
                ← Previous
              </Link>
            ) : null}
            <span className="px-3 text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            {page < totalPages ? (
              <Link href={pageHref(page + 1)} className="rounded-full border border-border bg-card px-4 py-2 hover:bg-muted">
                Next →
              </Link>
            ) : null}
          </nav>
        ) : null}
      </main>
    </ShopChrome>
  );
}
