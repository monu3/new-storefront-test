import type { ReactNode } from 'react';

import { ShopFrame } from '@store-app/theme-engine';

import { getStorefront, toStorefrontData } from '@/lib/storefront';

/**
 * The shop's own header, footer and palette around an inner storefront page.
 *
 * <p>A server component: it reads the same cached storefront payload as the home page and hands it
 * to `ShopFrame`. If the shop cannot be loaded the page still renders, unframed — a product page
 * without its shop's header is worse than one with it, but much better than an error.
 */
export async function ShopChrome({ shopSlug, children }: { shopSlug: string; children: ReactNode }) {
  const data = await getStorefront(shopSlug);
  if (!data) return <>{children}</>;
  return (
    <ShopFrame config={data.themeConfig ?? {}} data={toStorefrontData(data)}>
      {children}
    </ShopFrame>
  );
}
