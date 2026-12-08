import type { ThemeTokens } from '@store-app/theme-engine';

/**
 * One-click starting points for the Style tab.
 *
 * <p>An owner who is not a designer should not have to choose six hex values and a font family to
 * make their shop look intentional. These palettes are complete sets rather than a brand colour
 * alone: the background, text, muted surface and border have to agree with the primary, and picking
 * them separately is exactly how a dark tile ends up under dark text.
 *
 * <p>Every light palette clears 4.5:1 for body text on its own background. The dark palette does
 * too. The editor still shows the measured ratio, so the owner can verify rather than trust.
 */
export interface StylePalette {
  name: string;
  note: string;
  tokens: Partial<ThemeTokens>;
}

export const STYLE_PALETTES: ReadonlyArray<StylePalette> = [
  {
    name: 'Coast',
    note: 'Clean, clinical green',
    tokens: {
      primary: '#0f766e',
      background: '#ffffff',
      foreground: '#10201d',
      muted: '#f0fdfa',
      accent: '#ccfbf1',
      border: '#d7e9e5',
      ring: '#0f766e',
      mode: 'light',
    },
  },
  {
    name: 'Ink',
    note: 'Neutral and modern',
    tokens: {
      primary: '#111827',
      background: '#ffffff',
      foreground: '#111827',
      muted: '#f3f4f6',
      accent: '#e5e7eb',
      border: '#e5e7eb',
      ring: '#111827',
      mode: 'light',
    },
  },
  {
    name: 'Terracotta',
    note: 'Warm and handmade',
    tokens: {
      primary: '#b45309',
      background: '#fff8f0',
      foreground: '#2c1b10',
      muted: '#ffedd5',
      accent: '#fed7aa',
      border: '#f0d9c4',
      ring: '#b45309',
      mode: 'light',
    },
  },
  {
    name: 'Rose',
    note: 'Soft and beauty-led',
    tokens: {
      primary: '#be123c',
      background: '#fff7f8',
      foreground: '#2a1018',
      muted: '#ffe4e6',
      accent: '#fecdd3',
      border: '#f3d0d6',
      ring: '#be123c',
      mode: 'light',
    },
  },
  {
    name: 'Ocean',
    note: 'Bright and dependable',
    tokens: {
      primary: '#1d4ed8',
      background: '#ffffff',
      foreground: '#0f172a',
      muted: '#eff6ff',
      accent: '#dbeafe',
      border: '#d9e3f3',
      ring: '#1d4ed8',
      mode: 'light',
    },
  },
  {
    name: 'Olive',
    note: 'Natural and grocery-friendly',
    tokens: {
      primary: '#4d7c0f',
      background: '#fbfdf6',
      foreground: '#1a2410',
      muted: '#f1f7e6',
      accent: '#d9ecc0',
      border: '#dfe9cf',
      ring: '#4d7c0f',
      mode: 'light',
    },
  },
  {
    name: 'Plum',
    note: 'Boutique and considered',
    tokens: {
      primary: '#7e22ce',
      background: '#fbf7ff',
      foreground: '#21122f',
      muted: '#f3e8ff',
      accent: '#e9d5ff',
      border: '#e6d8f4',
      ring: '#7e22ce',
      mode: 'light',
    },
  },
  {
    name: 'Midnight',
    note: 'Dark, premium storefront',
    tokens: {
      primary: '#f59e0b',
      background: '#0f1115',
      foreground: '#f5f5f4',
      muted: '#1c1f26',
      accent: '#3f3f46',
      border: '#2a2e37',
      ring: '#f59e0b',
      mode: 'dark',
    },
  },
];

/**
 * Font pairs that exist on the visitor's device.
 *
 * <p>The storefront deliberately loads no webfonts, so a pair naming a font nobody has would fall
 * back silently. These use families shipped with Windows, macOS and Android, with Inter first
 * because it is common but still falls back cleanly.
 */
export interface StyleFontPair {
  name: string;
  note: string;
  heading: string;
  body: string;
}

export const STYLE_FONT_PAIRS: ReadonlyArray<StyleFontPair> = [
  {
    name: 'Modern',
    note: 'Inter throughout',
    heading: 'Inter',
    body: 'Inter',
  },
  {
    name: 'Editorial',
    note: 'Georgia headings, sans body',
    heading: 'Georgia',
    body: 'Inter',
  },
  {
    name: 'Classic',
    note: 'Georgia and Verdana',
    heading: 'Georgia',
    body: 'Verdana',
  },
  {
    name: 'Friendly',
    note: 'Trebuchet, rounded and warm',
    heading: 'Trebuchet MS',
    body: 'Inter',
  },
];

export interface RadiusPreset {
  name: string;
  value: string;
}

export const RADIUS_PRESETS: ReadonlyArray<RadiusPreset> = [
  { name: 'Sharp', value: '0rem' },
  { name: 'Soft', value: '0.5rem' },
  { name: 'Rounded', value: '0.75rem' },
  { name: 'Pill', value: '1.25rem' },
];
