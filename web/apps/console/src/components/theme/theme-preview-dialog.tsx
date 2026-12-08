import { useEffect, useState } from 'react';

import type { StorefrontData, ThemeConfig } from '@store-app/theme-engine';
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@store-app/ui';

import { DeviceToggle, PreviewFrame } from './preview-frame';
import type { PreviewDevice } from './preview-frame';

/**
 * A full-page look at a theme before the owner commits to it.
 *
 * <p><b>Why a modal rather than a taller card.</b> A card can show a hero and a row of categories;
 * it cannot show the product grid, the promise strip, the testimonial and the footer, which are
 * most of what makes one template different from another. The card is there to make a shortlist;
 * this is where the decision is actually made, so it gets the whole screen and a desktop/phone
 * switch that renders the real layouts.
 *
 * <p>The frame is read-only. A preview that can navigate to the live shop, or open a product page,
 * would lose the owner's place and has nothing to do with choosing a theme.
 */
export function ThemePreviewDialog({
  open,
  onOpenChange,
  name,
  category,
  description,
  config,
  data,
  installed,
  primaryLabel,
  primaryBusy = false,
  onPrimary,
  note,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  category?: string | null;
  description?: string | null;
  config?: ThemeConfig | string;
  data: StorefrontData | null;
  installed?: 'live' | 'draft' | null;
  primaryLabel: string;
  primaryBusy?: boolean;
  onPrimary: () => void;
  note: string;
}) {
  const [device, setDevice] = useState<PreviewDevice>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'phone' : 'desktop',
  );

  // Every opening starts on the layout the owner's own screen suggests. Keeping the last device
  // from a previous theme would open the next preview on a phone with no explanation.
  useEffect(() => {
    if (open) {
      setDevice(
        typeof window !== 'undefined' && window.innerWidth < 768 ? 'phone' : 'desktop',
      );
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[92vh] w-[min(1500px,calc(100vw-2rem))] max-w-none flex-col gap-0 p-0">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3 pr-12 sm:px-5 sm:pr-14">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {category ? (
                <span className="text-[10px] font-medium uppercase tracking-[0.09em] text-muted-foreground">
                  {category}
                </span>
              ) : null}
              {installed === 'live' ? <Badge variant="default">Live</Badge> : null}
              {installed === 'draft' ? <Badge variant="secondary">Draft</Badge> : null}
            </div>
            <DialogTitle className="mt-0.5 truncate font-heading text-lg font-medium tracking-[-0.02em]">
              {name}
            </DialogTitle>
            <DialogDescription className="mt-0.5 max-w-2xl text-xs text-muted-foreground">
              {description?.trim() || 'A complete storefront layout, ready to customise.'}
            </DialogDescription>
          </div>
          <DeviceToggle value={device} onChange={setDevice} />
        </div>

        <div className="min-h-0 flex-1 overflow-hidden bg-secondary/40 p-3 sm:p-4">
          {config && data ? (
            <PreviewFrame
              config={config}
              data={data}
              device={device}
              maxHeight="100%"
              className="h-full rounded-xl border border-border"
            />
          ) : (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border px-6 text-center text-sm text-muted-foreground">
              {config
                ? 'Loading your shop’s products and categories for the preview…'
                : 'This theme has no preview yet.'}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 sm:px-5">
          <p className="max-w-2xl text-xs text-muted-foreground">{note}</p>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button onClick={onPrimary} disabled={primaryBusy}>
              {primaryBusy ? 'Working…' : primaryLabel}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
