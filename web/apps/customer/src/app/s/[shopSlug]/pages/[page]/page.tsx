import type { Metadata } from 'next';
import Link from 'next/link';

import { parseTheme, ThemeRenderer } from '@store-app/theme-engine';

import { getStorefront, toStorefrontData } from '@/lib/storefront';
import { ShopChrome } from '@/app/s/[shopSlug]/shop-chrome';

/**
 * One of a theme's extra pages — About, Contact, Delivery (D8).
 *
 * <p>Laid out by the theme like the home page, and framed by the home page's header and footer
 * inside the renderer, so the page cannot drift from the rest of the shop. A page the theme does
 * not have, or has hidden, is a "not found" inside the shop's own chrome rather than a platform 404.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ shopSlug: string; page: string }>;
}): Promise<Metadata> {
  const { shopSlug, page } = await params;
  const data = await getStorefront(shopSlug);
  const found = data ? parseTheme(data.themeConfig ?? {}).theme.pages.find((p) => p.slug === page) : null;
  return { title: found && data ? `${found.title} — ${data.shopName}` : 'Page not found' };
}

export default async function ShopPage({
  params,
}: {
  params: Promise<{ shopSlug: string; page: string }>;
}) {
  const { shopSlug, page } = await params;
  const data = await getStorefront(shopSlug);
  const theme = data ? parseTheme(data.themeConfig ?? {}).theme : null;
  const found = theme?.pages.find((p) => p.slug === page && p.hidden !== true);

  if (!data || !found) {
    return (
      <ShopChrome shopSlug={shopSlug}>
        <main className="mx-auto max-w-3xl px-4 py-24 text-center">
          <h1 className="text-2xl font-semibold">Page not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">This shop does not have that page.</p>
          <Link href={`/s/${shopSlug}`} className="mt-4 inline-block text-sm font-medium text-primary hover:underline">
            Back to the shop
          </Link>
        </main>
      </ShopChrome>
    );
  }

  return <ThemeRenderer config={data.themeConfig ?? {}} data={toStorefrontData(data)} page={page} />;
}
