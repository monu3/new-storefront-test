import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { ThemeRenderer } from '@store-app/theme-engine';
import type { StorefrontData, ThemeConfig } from '@store-app/theme-engine';

import { PREVIEW_MESSAGE, type PreviewInbound, type PreviewOutbound } from '../components/theme/preview-protocol';

/**
 * The inside of the editor's preview iframe.
 *
 * <p><b>Why an iframe at all.</b> The storefront's layout is chosen by media queries, and a media
 * query measures the window. The old preview rendered the page at desktop width and scaled it,
 * which is honest for a desktop and cannot show a phone at all — and most of this platform's
 * customers are on phones. An iframe is a window of its own, so a 390px frame really is a phone:
 * the header wraps, the grid drops to two columns, exactly as a customer sees it.
 *
 * <p>The theme arrives by `postMessage` from the editor on the same origin, so every keystroke in
 * the editor repaints this frame without a network round trip. Clicks are reported back as the
 * section id under the pointer — that is the click-to-edit — and links do not navigate, because a
 * preview that wanders off to the live storefront on a misclick loses the owner's place.
 */
export function PreviewFramePage() {
  const [state, setState] = useState<Extract<PreviewInbound, { type: 'render' }> | null>(null);
  const hover = useRef<HTMLDivElement>(null);
  const picked = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);

  const post = (message: PreviewOutbound) =>
    window.parent.postMessage({ ...message, kind: PREVIEW_MESSAGE }, window.location.origin);

  useEffect(() => {
    document.documentElement.style.background = 'transparent';
    document.body.style.margin = '0';
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as PreviewInbound & { kind?: string };
      if (data?.kind !== PREVIEW_MESSAGE) return;
      if (data.type === 'render') setState(data);
    };
    window.addEventListener('message', onMessage);
    post({ type: 'ready' });
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Report the page height so the editor can size the frame to its content: the outer panel
  // scrolls, not the frame, which keeps a scaled desktop preview from needing two scrollbars.
  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const report = () => post({ type: 'height', height: Math.ceil(element.getBoundingClientRect().height) });
    report();
    const observer = new ResizeObserver(report);
    observer.observe(element);
    return () => observer.disconnect();
  }, [state !== null]);

  // Outline the selected section, and ask the editor to scroll to it when it was chosen there: the
  // frame is sized to its content, so the scrolling happens in the editor's panel, not in here.
  useLayoutEffect(() => {
    placeOverlay(picked.current, state?.selectedId ? findSection(state.selectedId) : null);
    if (state?.selectedId && state.scrollToSelected) {
      const el = findSection(state.selectedId);
      const rect = el ? unionRect(el) : null;
      if (rect) post({ type: 'scroll-to', top: rect.top + window.scrollY });
    }
  });

  if (!state) {
    return <div className="p-8 text-center text-sm text-neutral-500">Loading preview…</div>;
  }

  const interactive = state.interactive !== false;

  return (
    <div
      ref={root}
      className="relative"
      onClickCapture={(event) => {
        const target = event.target as HTMLElement;
        if (target.closest('a, button, form')) event.preventDefault();
        if (!interactive) return;
        const section = target.closest<HTMLElement>('[data-section-id]');
        if (section?.dataset.sectionId) {
          event.preventDefault();
          event.stopPropagation();
          post({ type: 'select', id: section.dataset.sectionId });
        }
      }}
      onSubmitCapture={(event) => event.preventDefault()}
      onMouseMove={(event) => {
        if (!interactive) return;
        const section = (event.target as HTMLElement).closest<HTMLElement>('[data-section-id]');
        placeOverlay(hover.current, section, section?.dataset.sectionType);
      }}
      onMouseLeave={() => placeOverlay(hover.current, null)}
      style={{ cursor: interactive ? 'pointer' : undefined }}
    >
      <ThemeRenderer
        config={state.config as ThemeConfig}
        data={state.data as StorefrontData}
        page={state.page}
        editable
      />
      <div
        ref={hover}
        aria-hidden
        className="pointer-events-none absolute z-[60] hidden rounded-sm outline outline-2 outline-offset-[-2px] outline-sky-500/70"
      >
        <span className="absolute left-0 top-0 rounded-br bg-sky-500 px-1.5 py-0.5 text-[11px] font-medium text-white" />
      </div>
      <div
        ref={picked}
        aria-hidden
        className="pointer-events-none absolute z-[61] hidden rounded-sm outline outline-[3px] outline-offset-[-3px] outline-sky-600"
      />
    </div>
  );
}

function findSection(id: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-section-id="${CSS.escape(id)}"]`);
}

/** A `display: contents` wrapper has no box of its own; its children do. */
function unionRect(wrapper: HTMLElement): DOMRect | null {
  const children = Array.from(wrapper.children) as HTMLElement[];
  const rects = children.map((c) => c.getBoundingClientRect()).filter((r) => r.width > 0 || r.height > 0);
  if (rects.length === 0) return null;
  const left = Math.min(...rects.map((r) => r.left));
  const top = Math.min(...rects.map((r) => r.top));
  const right = Math.max(...rects.map((r) => r.right));
  const bottom = Math.max(...rects.map((r) => r.bottom));
  return new DOMRect(left, top, right - left, bottom - top);
}

const LABELS: Record<string, string> = {
  'announcement-bar': 'Announcement bar',
  'site-header': 'Header',
  'site-footer': 'Footer',
};

function placeOverlay(overlay: HTMLDivElement | null, section: HTMLElement | null, type?: string) {
  if (!overlay) return;
  const rect = section ? unionRect(section) : null;
  const host = overlay.parentElement?.getBoundingClientRect();
  if (!rect || !host) {
    overlay.style.display = 'none';
    return;
  }
  overlay.style.display = 'block';
  overlay.style.left = `${rect.left - host.left}px`;
  overlay.style.top = `${rect.top - host.top}px`;
  overlay.style.width = `${rect.width}px`;
  overlay.style.height = `${rect.height}px`;
  const label = overlay.firstElementChild as HTMLElement | null;
  if (label && type) {
    label.textContent = `Edit ${LABELS[type] ?? type.replace(/-/g, ' ')}`;
  }
}
