import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ExternalLink, Eye, Search, Sparkles } from 'lucide-react';

import { theme as themeApi } from '@store-app/api-client';
import type { Dashboard, MarketplaceEntry, ThemeView } from '@store-app/api-client';
import { authorizedFetch, readEnv } from '@store-app/auth';
import type { AuthAdapter } from '@store-app/auth';
import { parseTheme } from '@store-app/theme-engine';
import type { StorefrontData, ThemeConfig } from '@store-app/theme-engine';
import { Badge, Button, Input, cn } from '@store-app/ui';

import { PageHeader } from '../components/page-header';
import { ScaledPreview } from '../components/theme/scaled-preview';
import { ThemePreviewDialog } from '../components/theme/theme-preview-dialog';

/**
 * The themes gallery — Appearance' landing screen.
 *
 * <p><b>Why this screen exists.</b> Appearance used to be one 997-line page that opened directly
 * into the builder: sections, live preview, inspector, colour tokens, the template marketplace and
 * the asset editor, all visible at once, all equally urgent. A shop owner arriving to "change how
 * my shop looks" had to work out which of nine panels answered that question. Dukaan's equivalent
 * opens on a wall of themes and nothing else, and the editing lives one click deeper. This is that
 * split.
 *
 * <p><b>What is deliberately not copied.</b> Dukaan's "Apply" makes a theme live the moment it is
 * clicked. Here a theme is installed as a <em>draft</em> and goes live only when published — the
 * rule the whole editor is built around, because a customer mid-scroll must never watch a
 * storefront rearrange itself. The button says "Use theme", not "Apply", so the difference is
 * legible before the click rather than discovered after it.
 *
 * <p><b>The gallery is ordered around the decision, not around the database.</b> The live theme and
 * drafts are facts about the shop; the template library is the thing the owner came here to use.
 * The installed themes therefore became a compact live card and a list of drafts, and the library
 * moved up the page with a search field, category counts, a preview modal and a device switch.
 *
 * <p><b>The previews are real.</b> Every card renders the actual `ThemeRenderer` with this shop's
 * actual products, scaled down. No template in this database has a `preview_media_id`, so the
 * screenshot-based approach the reference uses would have shown a placeholder on every card.
 */
export function ShopTheme({ auth }: { auth: AuthAdapter }) {
  const navigate = useNavigate();

  const [themes, setThemes] = useState<ThemeView[]>([]);
  const [configs, setConfigs] = useState<Record<string, ThemeConfig>>({});
  const [marketplace, setMarketplace] = useState<MarketplaceEntry[]>([]);
  const [previewData, setPreviewData] = useState<StorefrontData | null>(null);
  const [shopSlug, setShopSlug] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  /**
   * The shelf the owner is looking at.
   *
   * <p>Client-side because the whole catalogue arrives in one request: fourteen cards are not
   * worth a round trip per chip, and filtering here keeps the count on each chip honest.
   */
  const [shelf, setShelf] = useState<string>('All');
  const [query, setQuery] = useState('');
  /** The draft the owner has asked to delete, waiting for a second click. */
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  /** The theme or template currently open in the full-page preview. */
  const [preview, setPreview] = useState<
    | { kind: 'template'; template: MarketplaceEntry }
    | { kind: 'theme'; theme: ThemeView }
    | null
  >(null);

  /**
   * The shop's real storefront payload, for the previews.
   *
   * <p>Deliberately the same source the storefront itself uses, not fabricated demo products:
   * choosing a theme against invented products shows a shop that does not exist, and the owner
   * finds out what their real catalogue looks like after they have already picked.
   */
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const dash = await authorizedFetch(auth, '/api/v1/shop/dashboard');
        if (!dash.ok) throw new Error(`dashboard request failed: HTTP ${dash.status}`);
        const { shopSlug: slug } = (await dash.json()) as Dashboard;

        // The same public payload the live storefront page uses — not the dashboard DTO. A theme
        // is chosen against the shop's real catalogue, resolved by the same code path.
        const response = await authorizedFetch(auth, `/api/v1/p/shops/${slug}/storefront`);
        if (!response.ok) throw new Error(`storefront request failed: HTTP ${response.status}`);
        const body = (await response.json()) as StorefrontData;
        if (cancelled) return;
        setShopSlug(slug);
        setPreviewData({
          shopSlug: body.shopSlug,
          shopName: body.shopName,
          description: body.description ?? null,
          logoUrl: body.logoUrl ?? null,
          coverImageUrl: body.coverImageUrl ?? null,
          followerCount: body.followerCount,
          shopType: body.shopType,
          categories: body.categories ?? [],
          featuredProducts: body.featuredProducts ?? [],
          latestProducts: body.latestProducts ?? [],
          assets: body.assets ?? [],
        });
      } catch (error) {
        if (cancelled) return;
        setPreviewData(null);
        setStatus(`Preview data unavailable: ${describeError(error)}`);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [auth]);

  useEffect(() => {
    void (async () => {
      try {
        const [list, offers] = await Promise.all([themeApi.list(), themeApi.marketplace()]);
        // Live first, then most recently touched. The API's order is insertion order, which puts
        // the one theme an owner actually has live somewhere in the middle of a list of drafts.
        setThemes(
          [...list.themes].sort((a, b) =>
            a.published !== b.published
              ? a.published
                ? -1
                : 1
              : String(b.updatedAt).localeCompare(String(a.updatedAt)),
          ),
        );
        setMarketplace(offers);

        // The list endpoint carries no config, and a preview needs one. Two requests here is
        // cheaper than a second implementation of the theme renderer.
        const details = await Promise.all(
          list.themes.map((theme) => themeApi.get(theme.id).catch(() => null)),
        );
        const parsed: Record<string, ThemeConfig> = {};
        for (const detail of details) {
          if (detail) parsed[detail.theme.id] = parseTheme(detail.config).theme;
        }
        setConfigs(parsed);
      } catch (error) {
        setStatus(`Could not load your themes: ${describeError(error)}`);
      } finally {
        setLoading(false);
      }
    })();
  }, [auth]);

  const liveTheme = themes.find((theme) => theme.published) ?? null;
  const liveConfig = liveTheme ? configs[liveTheme.id] : undefined;
  const drafts = themes.filter((theme) => !theme.published);

  // A template may have been installed more than once. The live copy wins, because that is the
  // one the owner is being told they already have.
  const installedByTemplate = new Map<string, ThemeView>();
  for (const theme of themes) {
    if (!theme.templateId) continue;
    const existing = installedByTemplate.get(theme.templateId);
    if (!existing || theme.published) installedByTemplate.set(theme.templateId, theme);
  }

  // In catalogue order, not alphabetical: the API already sorts by sortOrder, and that is the
  // order an owner browsing "what have you got?" expects to see.
  const shelves = Array.from(
    new Set(marketplace.map((template) => template.category?.trim()).filter((c): c is string => !!c)),
  );
  const shelfCounts = new Map<string, number>();
  for (const template of marketplace) {
    const category = template.category?.trim();
    if (category) shelfCounts.set(category, (shelfCounts.get(category) ?? 0) + 1);
  }
  const needle = query.trim().toLowerCase();
  const shownTemplates = marketplace.filter((template) => {
    if (shelf !== 'All' && (template.category ?? '').trim() !== shelf) return false;
    if (!needle) return true;
    return `${template.name} ${template.description ?? ''} ${template.category ?? ''}`
      .toLowerCase()
      .includes(needle);
  });

  async function useTemplate(template: MarketplaceEntry) {
    setBusyId(template.id);
    setStatus(null);
    try {
      const installed = await themeApi.install(template.id);
      // Straight into the editor: a draft nobody is looking at is a theme the owner thinks they
      // applied but did not. The editor states that it is unpublished before anything else.
      navigate(`/shop/theme/customize?theme=${installed.id}`);
    } catch (error) {
      setStatus(`Could not use ${template.name}: ${describeError(error)}`);
    } finally {
      setBusyId(null);
    }
  }

  function edit(theme: ThemeView) {
    navigate(`/shop/theme/customize?theme=${theme.id}`);
  }

  /**
   * Deletes a draft.
   *
   * <p>Two clicks, because the same strip holds "Edit draft" and a stray click on a destructive
   * action is not recoverable — the document is gone. The server refuses a published theme
   * anyway, so the second click is about the person, not the data.
   */
  async function removeDraft(theme: ThemeView) {
    setRemovingId(theme.id);
    setStatus(null);
    try {
      await themeApi.remove(theme.id);
      setThemes((current) => current.filter((item) => item.id !== theme.id));
      setConfigs((current) => {
        const next = { ...current };
        delete next[theme.id];
        return next;
      });
      if (preview?.kind === 'theme' && preview.theme.id === theme.id) setPreview(null);
      setConfirmRemove(null);
      setStatus(`Draft “${theme.name}” removed. Your live storefront was not touched.`);
    } catch (error) {
      setStatus(`Could not remove ${theme.name}: ${describeError(error)}`);
    } finally {
      setRemovingId(null);
    }
  }

  const storefrontUrl = `${readEnv('VITE_STOREFRONT_URL') ?? 'http://localhost:3000'}/s/${shopSlug ?? ''}`;

  // Everything the preview dialog needs, resolved once from whichever card was clicked.
  const previewTemplate = preview?.kind === 'template' ? preview.template : null;
  const previewTheme = preview?.kind === 'theme' ? preview.theme : null;
  const previewInstalled = previewTemplate
    ? installedByTemplate.get(previewTemplate.id) ?? null
    : previewTheme;
  const previewConfig = previewTemplate
    ? previewTemplate.config
    : previewTheme
      ? configs[previewTheme.id]
      : undefined;
  const previewNote = previewInstalled
    ? previewInstalled.published
      ? 'This is your live theme. Changes are saved and published together, so customers never see a half-finished layout.'
      : 'This draft is not visible to customers. Save it as often as you like, then publish when it is ready.'
    : 'Previewing with your shop’s real products. Choosing this theme creates a draft; customers keep seeing the current live theme until you publish.';

  function previewPrimary() {
    if (!previewInstalled) {
      if (previewTemplate) {
        setPreview(null);
        void useTemplate(previewTemplate);
      }
      return;
    }
    setPreview(null);
    edit(previewInstalled);
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Appearance"
          description="Choose how your shop looks. Every theme is a complete storefront; pick one, preview it with your own products, then make it yours."
        />
        <p className="text-sm text-muted-foreground">Loading your themes…</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Appearance"
        description="Choose how your shop looks. Every theme is a complete storefront; pick one, preview it with your own products, then make it yours."
        actions={
          shopSlug ? (
            <Button variant="outline" onClick={() => window.open(storefrontUrl, '_blank')}>
              <ExternalLink className="mr-1.5 size-4" aria-hidden />
              Preview store
            </Button>
          ) : null
        }
      />

      {status ? (
        <p role="status" className="whitespace-pre-line rounded-lg border border-border bg-secondary px-4 py-3 text-sm text-secondary-foreground">
          {status}
        </p>
      ) : null}

      {/* ------------------------------------------------------------ current theme */}
      <section aria-labelledby="current-theme">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-muted-foreground">
              Your shop
            </p>
            <h2 id="current-theme" className="mt-1 font-heading text-xl font-medium tracking-[-0.02em]">
              Current theme
            </h2>
          </div>
          {liveTheme ? (
            <p className="text-xs text-muted-foreground">
              Customers see this theme right now.
            </p>
          ) : null}
        </div>

        {liveTheme ? (
          <div className="overflow-hidden rounded-2xl border border-primary/30 bg-card">
            <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.65fr)]">
              <button
                type="button"
                aria-label={`Preview ${liveTheme.name}`}
                onClick={() => setPreview({ kind: 'theme', theme: liveTheme })}
                className="group relative block w-full min-w-0 border-b border-border bg-secondary/30 p-3 text-left lg:border-b-0 lg:border-r"
              >
                <div className="overflow-hidden rounded-lg border border-border bg-white">
                  {liveConfig && previewData ? (
                    <ScaledPreview
                      config={liveConfig}
                      data={previewData}
                      className="h-[260px] w-full overflow-hidden bg-white sm:h-[320px]"
                    />
                  ) : (
                    <div className="flex h-[260px] items-center justify-center px-6 text-center text-xs text-muted-foreground sm:h-[320px]">
                      Loading preview…
                    </div>
                  )}
                </div>
                <span className="pointer-events-none absolute inset-3 flex items-end justify-center rounded-lg bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-medium text-slate-900 shadow-sm">
                    <Eye className="size-3.5" aria-hidden />
                    Open full preview
                  </span>
                </span>
              </button>

              <div className="flex min-w-0 flex-col justify-between gap-6 p-5 lg:p-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success">
                      <span className="size-1.5 rounded-full bg-success" aria-hidden />
                      Live
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {liveTheme.publishedAt
                        ? `Published ${new Date(liveTheme.publishedAt).toLocaleDateString()}`
                        : 'Published'}
                    </span>
                  </div>
                  <h3 className="mt-3 font-heading text-2xl font-medium tracking-[-0.02em]">
                    {liveTheme.name}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    Your products, pages and orders stay exactly where they are when you change the
                    look. Colours, fonts and sections all live in the customiser.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
                    <span className="rounded-full border border-border px-2 py-0.5">
                      {liveConfig?.sections.length ?? 0} sections
                    </span>
                    <span className="rounded-full border border-border px-2 py-0.5">
                      Colours &amp; fonts
                    </span>
                    <span className="rounded-full border border-border px-2 py-0.5">
                      Mobile ready
                    </span>
                  </div>
                  {drafts.length > 0 ? (
                    <button
                      type="button"
                      onClick={() =>
                        document.getElementById('drafts')?.scrollIntoView({ behavior: 'smooth' })
                      }
                      className="mt-3 text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                    >
                      {drafts.length === 1 ? '1 draft is' : `${drafts.length} drafts are`} waiting to
                      be published
                    </button>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button onClick={() => edit(liveTheme)}>Customize</Button>
                  <Button
                    variant="outline"
                    onClick={() => setPreview({ kind: 'theme', theme: liveTheme })}
                  >
                    Preview
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => window.open(storefrontUrl, '_blank')}
                  >
                    Open store
                    <ExternalLink className="ml-1.5 size-3.5" aria-hidden />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-border px-6 py-8">
            <div>
              <p className="text-sm font-medium">No live theme yet</p>
              <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                Your storefront is showing the platform default. Choose a theme below, preview it
                with your products, then publish it to go live.
              </p>
            </div>
            <Button onClick={() => document.getElementById('templates')?.scrollIntoView({ behavior: 'smooth' })}>
              Choose a theme
              <ArrowRight className="ml-1.5 size-4" aria-hidden />
            </Button>
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------ template library */}
      <section id="templates" aria-labelledby="templates-title" className="scroll-mt-24">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-primary" aria-hidden />
              <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-muted-foreground">
                Theme library
              </p>
            </div>
            <h2
              id="templates-title"
              className="mt-1 font-heading text-2xl font-medium tracking-[-0.025em]"
            >
              Choose a new look
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Complete storefront layouts, built for a trade. Preview any theme with your own
              products before you decide; nothing goes live until you publish.
            </p>
          </div>
          <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
            <div className="relative min-w-[200px] flex-1 sm:flex-none">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search themes"
                aria-label="Search themes"
                className="h-9 w-full pl-9 sm:w-56"
              />
            </div>
            <p className="hidden text-xs text-muted-foreground sm:block">
              {shownTemplates.length === marketplace.length
                ? `${marketplace.length} themes`
                : `${shownTemplates.length} of ${marketplace.length}`}
            </p>
          </div>
        </div>

        {shelves.length > 0 ? (
          <div
            role="group"
            aria-label="Filter templates by category"
            className="mb-5 flex flex-wrap gap-2"
          >
            {['All', ...shelves].map((option) => {
              const count = option === 'All' ? marketplace.length : (shelfCounts.get(option) ?? 0);
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={shelf === option}
                  onClick={() => setShelf(option)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                    shelf === option
                      ? 'border-white/[0.14] bg-white/[0.09] text-foreground'
                      : 'border-white/[0.07] bg-white/[0.02] text-muted-foreground hover:border-white/[0.14] hover:text-foreground',
                  )}
                >
                  {option}
                  <span
                    className={cn(
                      'text-[10px]',
                      shelf === option ? 'text-foreground/60' : 'text-muted-foreground/60',
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        {marketplace.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border px-6 py-10 text-center">
            <p className="text-sm font-medium">Nothing to choose from yet</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              Every template is filtered by your shop type and plan. There is no match for this
              shop right now.
            </p>
          </div>
        ) : shownTemplates.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border px-6 py-10 text-center">
            <p className="text-sm font-medium">No themes match</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              Try another category or a shorter search.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setQuery('');
                setShelf('All');
              }}
            >
              Clear filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {shownTemplates.map((template) => {
              const installed = installedByTemplate.get(template.id) ?? null;
              return (
                <TemplateCard
                  key={template.id}
                  template={template}
                  data={previewData}
                  installed={installed}
                  busy={busyId === template.id}
                  onPreview={() => setPreview({ kind: 'template', template })}
                  onPrimary={() => {
                    if (installed) edit(installed);
                    else void useTemplate(template);
                  }}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------ drafts */}
      {drafts.length > 0 ? (
        <section id="drafts" aria-labelledby="draft-themes" className="scroll-mt-24">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 id="draft-themes" className="font-heading text-xl font-medium tracking-[-0.02em]">
                Drafts
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Not visible to customers until you publish. Delete the ones you are not using.
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              {drafts.length === 1 ? '1 draft' : `${drafts.length} drafts`}
            </p>
          </div>

          <div className="grid gap-3">
            {drafts.map((theme) => {
              const confirming = confirmRemove === theme.id;
              const removing = removingId === theme.id;
              const draftConfig = configs[theme.id];
              return (
                <div
                  key={theme.id}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3 sm:flex-nowrap"
                >
                  <div className="h-[72px] w-[115px] shrink-0 overflow-hidden rounded-lg border border-border bg-white">
                    {draftConfig && previewData ? (
                      <ScaledPreview
                        config={draftConfig}
                        data={previewData}
                        className="h-full w-full overflow-hidden bg-white"
                      />
                    ) : (
                      <div className="grid h-full place-items-center bg-secondary/40 text-[10px] text-muted-foreground">
                        No preview
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold">{theme.name}</p>
                      <Badge variant="secondary" className="text-[10px]">
                        Draft
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Updated {new Date(theme.updatedAt).toLocaleDateString()} · not visible to
                      customers
                    </p>
                  </div>

                  <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto sm:justify-end">
                    {confirming ? (
                      <>
                        <span className="mr-1 text-xs text-muted-foreground">Delete this draft?</span>
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={removing}
                          onClick={() => void removeDraft(theme)}
                        >
                          {removing ? 'Removing…' : 'Delete'}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={removing}
                          onClick={() => setConfirmRemove(null)}
                        >
                          Keep
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setPreview({ kind: 'theme', theme })}
                        >
                          Preview
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => edit(theme)}>
                          Customize
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => setConfirmRemove(theme.id)}
                        >
                          Remove
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <ThemePreviewDialog
        open={preview !== null}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
        name={previewTemplate?.name ?? previewTheme?.name ?? ''}
        category={previewTemplate?.category ?? null}
        description={
          previewTemplate?.description ??
          (previewTheme
            ? previewTheme.published
              ? 'Your live theme. Preview it with your real products.'
              : 'An unpublished theme draft.'
            : null)
        }
        config={previewConfig}
        data={previewData}
        installed={
          previewInstalled ? (previewInstalled.published ? 'live' : 'draft') : null
        }
        primaryLabel={
          previewInstalled
            ? previewInstalled.published
              ? 'Customize live theme'
              : 'Open draft'
            : 'Use this theme'
        }
        primaryBusy={previewTemplate ? busyId === previewTemplate.id : false}
        onPrimary={previewPrimary}
        note={previewNote}
      />
    </div>
  );
}

/**
 * One template in the library.
 *
 * <p>The preview is a real render, the action is explicit, and the whole card never installs
 * anything by itself. Dukaan's cards apply on click; that is a one-click irreversible-looking
 * action for a shop owner who was only trying to see what a theme looked like.
 */
function TemplateCard({
  template,
  data,
  installed,
  busy,
  onPreview,
  onPrimary,
}: {
  template: MarketplaceEntry;
  data: StorefrontData | null;
  installed: ThemeView | null;
  busy: boolean;
  onPreview: () => void;
  onPrimary: () => void;
}) {
  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:border-white/[0.16] hover:shadow-lg">
      <div className="relative border-b border-border bg-secondary/40 p-2.5">
        <div className="overflow-hidden rounded-lg border border-border bg-white">
          {data ? (
            <ScaledPreview
              config={template.config}
              data={data}
              className="aspect-[16/11] w-full overflow-hidden bg-white"
            />
          ) : (
            <div className="flex aspect-[16/11] items-center justify-center px-6 text-center text-xs text-muted-foreground">
              Waiting for your products to render a preview…
            </div>
          )}
        </div>

        <div className="pointer-events-none absolute inset-2.5 flex items-center justify-center rounded-lg bg-black/0 opacity-0 transition-all group-hover:bg-black/35 group-hover:opacity-100 group-focus-within:bg-black/35 group-focus-within:opacity-100">
          <Button
            size="sm"
            variant="secondary"
            className="pointer-events-auto"
            onClick={onPreview}
          >
            <Eye className="mr-1.5 size-3.5" aria-hidden />
            Preview theme
          </Button>
        </div>

        {installed ? (
          <Badge
            className={cn(
              'absolute left-4 top-4 border-0',
              installed.published
                ? 'bg-success text-white'
                : 'bg-amber-300 text-amber-950',
            )}
          >
            {installed.published ? 'Live' : 'Installed'}
          </Badge>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            {template.category ? (
              <p className="text-[10px] font-medium uppercase tracking-[0.09em] text-muted-foreground">
                {template.category}
              </p>
            ) : null}
            <h3 className="mt-0.5 font-heading text-[17px] font-medium tracking-[-0.01em]">
              {template.name}
            </h3>
          </div>
          <Badge variant="secondary" className="shrink-0 text-[10px]">
            {template.priceTier === 'FREE' ? 'Free' : 'Included'}
          </Badge>
        </div>

        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {template.description?.trim() || `${template.sectionCount} sections`}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onPreview}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Preview
            <ArrowRight className="size-3.5" aria-hidden />
          </button>
          <Button
            size="sm"
            variant={installed ? 'outline' : 'default'}
            disabled={busy}
            onClick={onPrimary}
          >
            {busy
              ? 'Installing…'
              : installed
                ? installed.published
                  ? 'Customize'
                  : 'Open draft'
                : 'Use theme'}
          </Button>
        </div>
      </div>
    </article>
  );
}

/**
 * Turns a thrown error into something an owner can act on.
 *
 * <p>The backend returns every theme problem in `issues`, so all of them are shown rather than
 * the first — five corrections should not take five round trips.
 */
function describeError(error: unknown): string {
  const e = error as { status?: number; body?: Record<string, unknown>; message?: string };
  const issues = e?.body?.issues;
  if (Array.isArray(issues) && issues.length > 0) {
    return `The theme could not be saved:\n${issues.map((i) => `• ${i}`).join('\n')}`;
  }
  if (typeof e?.body?.detail === 'string') {
    return e.body.detail;
  }
  return e?.message ?? 'Something went wrong.';
}
