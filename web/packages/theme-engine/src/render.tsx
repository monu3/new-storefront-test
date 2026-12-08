/**
 * The theme renderer (D8).
 *
 * A pure server component: it takes a theme document and the storefront data, resolves every
 * section, and streams the markup. No fetching, no hooks, no effects — which is what makes the
 * page indexable and share-previewable (D1), and what makes the editor preview identical to the
 * live storefront because both call this same function with the same input.
 *
 * <p><b>There is deliberately no {@code onIssues} callback.</b> It existed, and calling it from the
 * render body set state in the <em>parent</em> mid-render, which React rejects — and because every
 * parse produced a fresh {@code issues} array, re-rendering the parent, which re-rendered this,
 * it was also an infinite loop: "Maximum update depth exceeded".
 *
 * <p>A component cannot both report and stay pure, so reporting belongs to the caller. The editor
 * parses the same document with the exported {@link parseTheme} and reads the issues itself; the
 * storefront renders them through {@code <ThemeIssues>}, which is already inline below. This went
 * unnoticed for a long time because the editor's API calls were unauthenticated and never
 * returned a theme to render at all — two independent faults, one hiding the other.
 */

import type { CSSProperties, ReactNode } from 'react';

import { SECTION_COMPONENTS, UnknownSection } from './sections';
import type { SectionProps } from './sections';
import { themeScopeStyle } from './tokens';
import type { ThemeConfig } from './schema';
import { parseTheme } from './schema';
import { resolveSections } from './resolve';
import type { ResolvedSection, StorefrontData } from './resolve';

/**
 * How wide a page is allowed to get.
 *
 * <p>The renderer owns the column, not the page that embeds it: a theme that asks to be wide has
 * to be wide in the console preview too, or the preview stops being a preview. Gutters are the
 * same at every width so a section's tinted band can cancel them with the same negative margin.
 */
const PAGE_WIDTH: Record<'standard' | 'wide' | 'full', string> = {
  standard: 'mx-auto w-full max-w-6xl px-4 sm:px-6',
  wide: 'mx-auto w-full max-w-[1440px] px-4 sm:px-6',
  full: 'w-full px-4 sm:px-6',
};

export interface ThemeRendererProps {
  /** The raw theme document, exactly as stored. Parsed here so a bad one degrades rather than throws. */
  config: string | ThemeConfig | unknown;
  data: StorefrontData;
  /** Wrapper class, so the editor can add its own chrome around the same content. */
  className?: string;
  /**
   * Render a visible notice when the theme does not validate.
   *
   * <p>On by default, and it should stay that way. A theme that fails to parse used to produce an
   * <em>empty page</em> — no error, no partial render, no trace — because `parseTheme` degrades to
   * an empty theme by design. That is the right behaviour for a parser and the wrong behaviour for
   * a renderer, and the two have to be separated here.
   *
   * <p>Set it to false only where a blank area is genuinely the intent, which in practice means
   * nowhere.
   */
  showIssues?: boolean;
  /**
   * Render one of the theme's extra pages instead of the home page. The page's own sections are
   * framed by the home page's announcement bar, header and footer.
   */
  page?: string | null;
  /**
   * Tag every section with `data-section-id`, for the editor's click-to-edit preview. The tag is a
   * `display: contents` wrapper, so it adds no box — a sticky header still sticks to the page
   * rather than to a wrapper of its own height. Off on the storefront.
   */
  editable?: boolean;
}

/** The sections a page renders: the home page's chrome around the page's own content. */
export function pageSections(theme: ThemeConfig, page?: string | null): ThemeConfig['sections'] {
  if (!page) return theme.sections;
  const found = theme.pages.find((p) => p.slug === page);
  if (!found) return [];
  const top = theme.sections.filter((s) => FRAME_TOP.has(s.type));
  const bottom = theme.sections.filter((s) => FRAME_BOTTOM.has(s.type));
  return [...top, ...found.sections, ...bottom];
}

export function ThemeRenderer({
  config,
  data,
  className,
  showIssues = true,
  page = null,
  editable = false,
}: ThemeRendererProps) {
  // `parseTheme` handles both an object and a JSON string, and reports malformed JSON as an
  // issue rather than throwing, so a storefront degrades to a visible notice instead of a 500.
  const { theme, issues } = parseTheme(config);

  const resolved = resolveSections(pageSections(theme, page), data, theme.layout);

  // A theme that does not validate still renders its valid parts, and says so. Swallowing it is
  // how a storefront ends up silently blank.
  const invalid = issues.length > 0;

  // The announcement bar is a band, not a content column. Rendering it inside the page width
  // left white margins beside the coloured strip on every wide screen, which read as a mistake
  // rather than a design. The rest of the page keeps the theme's width.
  const bars = resolved.filter((section) => section.section.type === 'announcement-bar');
  const content = resolved.filter((section) => section.section.type !== 'announcement-bar');

  const renderSection = (section: ResolvedSection) =>
    editable ? (
      <div
        key={section.section.id}
        data-section-id={section.section.id}
        data-section-type={section.section.type}
        style={{ display: 'contents' }}
      >
        <Section resolved={section} />
      </div>
    ) : (
      <Section key={section.section.id} resolved={section} />
    );

  return (
    <div
      /*
        The theme paints its own page.

        <p>Tokens were written here but nothing consumed `--background`, so a theme's background
        colour only appeared on the few elements that asked for `bg-background` — a header search
        pill on a shop whose stored background was, accidentally, rose, while the page around it
        stayed the platform's cream. Every template's tinted page (the parchment, the blush, the
        near-white green) was invisible on the storefront and in the gallery. Painting the root is
        the one place that makes a theme a page rather than a stack of sections.
      */
      className={`bg-background pb-16 text-foreground ${className ?? ''}`}
      // Tokens are written to a scoped element, not :root. A storefront's palette must not leak
      // into the admin console in the same tab, and two storefronts previewed side by side must not
      // fight over one global variable.
      style={themeScopeStyle(theme.tokens) as CSSProperties}
    >
      {bars.map(renderSection)}
      <div className={PAGE_WIDTH[theme.layout.width]}>
        {invalid ? <ThemeIssues issues={issues} visible={showIssues} shop={data.shopName} /> : null}
        {content.map(renderSection)}
        {invalid && resolved.length === 0 ? (
          // Nothing parsed, so nothing to show. A shop with an entirely invalid theme still gets a
          // storefront rather than a white page.
          <section className="py-16 text-center">
            <h1 className="text-2xl font-bold">{data.shopName}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              This storefront has not been set up yet.
            </p>
          </section>
        ) : null}
      </div>
    </div>
  );
}

/** Sections that are the shop's chrome rather than page content. */
const FRAME_TOP = new Set(['announcement-bar', 'site-header']);
const FRAME_BOTTOM = new Set(['site-footer']);

export interface ShopFrameProps {
  config: string | ThemeConfig | unknown;
  data: StorefrontData;
  children: ReactNode;
}

/**
 * A shop's chrome around a page the theme does not lay out — product, category, cart, checkout.
 *
 * <p>Only the home page used to render the theme, so a customer who clicked a product left the
 * shop: no shop header, no menu, no footer, and the platform's palette in place of the shop's. A
 * green grocery became a brown page with a breadcrumb. This applies the same tokens and renders
 * the theme's own announcement bar, header and footer — the same section components as the home
 * page, so the chrome cannot drift between the two.
 *
 * <p>The page content sits outside the theme column: inner pages set their own width, and nesting
 * them inside the column doubled the gutters.
 */
export function ShopFrame({ config, data, children }: ShopFrameProps) {
  const { theme } = parseTheme(config);
  const resolved = resolveSections(theme.sections, data, theme.layout);
  const top = resolved.filter((r) => FRAME_TOP.has(r.section.type));
  const bottom = resolved.filter((r) => FRAME_BOTTOM.has(r.section.type));
  // Same band rule as the home page: the announcement is full-bleed, the header stays in the column.
  const topBars = top.filter((r) => r.section.type === 'announcement-bar');
  const topHeader = top.filter((r) => r.section.type !== 'announcement-bar');

  return (
    <div
      className="min-h-dvh bg-background pb-16 text-foreground"
      style={themeScopeStyle(theme.tokens) as CSSProperties}
    >
      {topBars.map((section) => (
        <Section key={section.section.id} resolved={section} />
      ))}
      {topHeader.length > 0 ? (
        <div className={PAGE_WIDTH[theme.layout.width]}>
          {topHeader.map((section) => (
            <Section key={section.section.id} resolved={section} />
          ))}
        </div>
      ) : null}
      {children}
      {bottom.length > 0 ? (
        <div className={PAGE_WIDTH[theme.layout.width]}>
          {bottom.map((section) => (
            <Section key={section.section.id} resolved={section} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Reports a theme that failed validation.
 *
 * <p>Logged on the server whatever the caller asks for: a storefront rendering a degraded theme
 * with nobody watching the logs is exactly the situation where the log line matters most.
 */
function ThemeIssues({
  issues,
  visible,
  shop,
}: {
  issues: string[];
  visible: boolean;
  shop: string;
}) {
  if (typeof console !== 'undefined') {
    console.error(`[theme] ${shop}: the theme document did not validate`, issues);
  }
  if (!visible) {
    return null;
  }
  return (
    <div
      // eslint-disable-next-line jsx-a11y/role-supports-aria-props
      role="status"
      data-theme-issues={issues.length}
      className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm"
    >
      <p className="font-medium">This storefront could not be laid out as configured.</p>
      <ul className="mt-1 list-disc pl-5 text-muted-foreground">
        {issues.slice(0, 5).map((issue) => (
          <li key={issue}>{issue}</li>
        ))}
      </ul>
      {issues.length > 5 ? (
        <p className="mt-1 text-muted-foreground">and {issues.length - 5} more.</p>
      ) : null}
    </div>
  );
}

/**
 * Renders one section.
 *
 * <p>The lookup is total — the map is a `Record` over the closed union, so TypeScript guarantees a
 * component exists — with a runtime guard anyway. A theme persisted by a build that knew a type
 * this one does not must degrade to a visible placeholder, which is the entire point of
 * `unknown-section`.
 *
 * <p><b>Rendered as JSX, not invoked as a function.</b> This used to be `Component({ resolved })`.
 * That is fine when the result goes straight to the server renderer, which is why the storefront
 * was correct and nothing looked wrong. On the client it handed React a bare `ReactNode` produced
 * by a function React never reconciled, and the section rendered as nothing at all. The Appearance
 * preview showed a valid seven-section theme as an empty box — no error, no console warning.
 *
 * <p>Two renderers disagreeing about the same theme is exactly the failure this engine exists to
 * prevent, and no amount of reading the code finds it: it needs a browser on both paths.
 */
function Section({ resolved }: SectionProps): ReactNode {
  const Component = SECTION_COMPONENTS[resolved.section.type] as
    | ((props: SectionProps) => ReactNode)
    | undefined;

  if (!Component) {
    return <UnknownSection resolved={resolved} />;
  }
  return <Component resolved={resolved} />;
}

export type { StorefrontData, ResolvedSection };
