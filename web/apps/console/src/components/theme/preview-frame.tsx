import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import type { StorefrontData, ThemeConfig } from '@store-app/theme-engine';
import { cn } from '@store-app/ui';

import { PREVIEW_MESSAGE, type PreviewInbound, type PreviewOutbound } from './preview-protocol';

export type PreviewDevice = 'desktop' | 'phone';

const WIDTH: Record<PreviewDevice, number> = { desktop: 1280, phone: 390 };

/**
 * The storefront in a real window of its own — see `pages/preview-frame.tsx` for why.
 *
 * <p>The frame is always laid out at the device's true width and then scaled to fit the panel, so
 * a phone preview uses the phone layout and a desktop preview the desktop one, whatever size the
 * editor happens to be. The frame grows to its content and this panel scrolls, so there is one
 * scrollbar and the scale applies to the whole page.
 */
export function PreviewFrame({
  config,
  data,
  page = null,
  device,
  selectedId = null,
  onSelect,
  className,
  maxHeight = '72vh',
}: {
  config: ThemeConfig | string;
  data: StorefrontData;
  page?: string | null;
  device: PreviewDevice;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  className?: string;
  maxHeight?: string;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [contentHeight, setContentHeight] = useState(900);
  const [boxWidth, setBoxWidth] = useState(0);
  const lastSelected = useRef<string | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const width = WIDTH[device];
  // Never enlarge: a phone frame in a wide panel stays phone-sized and is centred.
  const scale = boxWidth > 0 ? Math.min(1, (boxWidth - (device === 'phone' ? 32 : 0)) / width) : 0.5;

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () => setBoxWidth(element.getBoundingClientRect().width);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== frame.current?.contentWindow) return;
      const message = event.data as PreviewOutbound & { kind?: string };
      if (message?.kind !== PREVIEW_MESSAGE) return;
      if (message.type === 'ready') setReady(true);
      if (message.type === 'height') setContentHeight(Math.max(200, message.height));
      if (message.type === 'select') onSelectRef.current?.(message.id);
      if (message.type === 'scroll-to' && scroller.current) {
        scroller.current.scrollTo({ top: Math.max(0, message.top * scale - 80), behavior: 'smooth' });
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [scale]);

  // A remount (device switch) starts a fresh frame, which must announce itself again.
  useEffect(() => setReady(false), [device]);

  useEffect(() => {
    if (!ready || !frame.current?.contentWindow) return;
    const scrollToSelected = selectedId !== null && selectedId !== lastSelected.current;
    lastSelected.current = selectedId;
    const message: PreviewInbound & { kind: string } = {
      kind: PREVIEW_MESSAGE,
      type: 'render',
      config,
      data,
      page,
      selectedId,
      scrollToSelected,
      interactive: Boolean(onSelect),
    };
    frame.current.contentWindow.postMessage(message, window.location.origin);
  }, [ready, config, data, page, selectedId, onSelect]);

  return (
    <div ref={box} className={cn('w-full', className)}>
      <div ref={scroller} className="overflow-y-auto overflow-x-hidden" style={{ maxHeight }}>
        <div
          className={cn('mx-auto', device === 'phone' && 'my-4')}
          style={{ width: width * scale, height: contentHeight * scale }}
        >
          <iframe
            key={device}
            ref={frame}
            title={device === 'phone' ? 'Phone preview' : 'Desktop preview'}
            src="/preview-frame"
            className={cn(
              'origin-top-left border-0 bg-white',
              device === 'phone' && 'rounded-[28px] shadow-[0_0_0_10px_#1f1f1f,0_20px_40px_-10px_rgba(0,0,0,0.4)]',
            )}
            style={{ width, height: contentHeight, transform: `scale(${scale})` }}
          />
        </div>
      </div>
    </div>
  );
}

/** Desktop / phone switch for a preview. */
export function DeviceToggle({
  value,
  onChange,
}: {
  value: PreviewDevice;
  onChange: (device: PreviewDevice) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Preview size" className="inline-flex rounded-lg border border-border bg-background p-0.5">
      {(['desktop', 'phone'] as const).map((device) => (
        <button
          key={device}
          type="button"
          role="radio"
          aria-checked={value === device}
          onClick={() => onChange(device)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
            value === device ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {device === 'desktop' ? (
            <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
              <rect x="2" y="4" width="20" height="13" rx="2" />
              <path d="M8 21h8M12 17v4" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
              <rect x="6" y="2" width="12" height="20" rx="2.5" />
              <path d="M11 18h2" />
            </svg>
          )}
          {device === 'desktop' ? 'Desktop' : 'Phone'}
        </button>
      ))}
    </div>
  );
}
