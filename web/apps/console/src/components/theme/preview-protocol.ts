import type { StorefrontData, ThemeConfig } from '@store-app/theme-engine';

/** Tags every message so the frame ignores anything else a browser extension posts. */
export const PREVIEW_MESSAGE = 'store-app:theme-preview';

/** Editor → frame. */
export type PreviewInbound = {
  type: 'render';
  config: ThemeConfig | string;
  data: StorefrontData;
  page: string | null;
  selectedId: string | null;
  /** True when the selection changed in the editor, so the frame scrolls to it. */
  scrollToSelected?: boolean;
  /** False for a read-only preview such as the template gallery. */
  interactive?: boolean;
};

/** Frame → editor. */
export type PreviewOutbound =
  | { type: 'ready' }
  | { type: 'height'; height: number }
  | { type: 'select'; id: string }
  | { type: 'scroll-to'; top: number };
