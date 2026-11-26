import type { Metadata } from 'next';

import { ThemeRenderer } from '@store-app/theme-engine';

import { getStorefront, toStorefrontData } from '@/lib/storefront';
import StorefrontLayout from './layout';

/**
 * Storefront home, rendered on the server (D1, D8).
 *
 * <p>One fetch for everything the page needs: the shop, its published theme, and the data the
 * commerce sections render from. The theme document is rendered by `ThemeRenderer` — the same
 * function the console's editor preview calls, so the preview and the storefront cannot drift.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ shopSlug: string }>;
}): Promise<Metadata> {
  const { shopSlug } = await params;
  const data = await getStorefront(shopSlug);

  if (!data) {
    return { title: 'Shop not found' };
  }

  return {
    title: data.shopName,
    description: data.description ?? `Shop at ${data.shopName}`,
    openGraph: {
      title: data.shopName,
      description: data.description ?? `Shop at ${data.shopName}`,
      // The cover image is what a WhatsApp or Facebook preview shows. Without it a shared link
      // renders as a bare title, which is the difference between a link that gets clicked and one
      // that does not — and social selling is a Phase 8 feature this has to be ready for.
      images: data.coverImageUrl ? [{ url: data.coverImageUrl }] : undefined,
    },
  };
}

export default async function ShopHome({
  params,
}: {
  params: Promise<{ shopSlug: string }>;
}) {
  const { shopSlug } = await params;
  const data = await getStorefront(shopSlug);

  if (!data) {
    return (
      <StorefrontLayout>
        <div className="mx-auto max-w-3xl px-4 py-24 text-center">
          <h1 className="text-2xl font-bold">Shop not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This shop may not exist, or it may not be published yet.
          </p>
        </div>
      </StorefrontLayout>
    );
  }

  return (
    <StorefrontLayout>
      {/* The theme owns the column width (layout.width) and the page surface, so this wrapper
          must impose neither. The shell already provides the `main` landmark. */}
      <div>
        <ThemeRenderer
          config={data.themeConfig ?? {}}
          data={toStorefrontData(data)}
        />
      </div>
    </StorefrontLayout>
  );
}
