import { create } from 'zustand';

import type { ThemeConfig, ThemePage, ThemeSection } from '@store-app/theme-engine';

/**
 * Theme editor draft state.
 *
 * Edits happen here and are published explicitly. A live storefront must never be half-edited:
 * the shop owner drags a section around, and a customer mid-scroll would otherwise see the
 * layout jump. So the draft stays local until `markSaved()`.
 *
 * Undo/redo holds whole config snapshots. Themes are a few KB of JSON, so copying is cheaper
 * and far less bug-prone than inverse patches — and it makes an undo always correct rather than
 * approximately correct.
 */

const HISTORY_LIMIT = 50;

interface ThemeEditorState {
  draft: ThemeConfig | null;
  saved: ThemeConfig | null;
  past: ThemeConfig[];
  future: ThemeConfig[];
  selectedSectionId: string | null;
  /** The page being edited: `null` is the home page, otherwise a page slug. */
  activePage: string | null;
  dirty: boolean;
  saving: boolean;

  load(config: ThemeConfig | null): void;
  updateTokens(tokens: Partial<ThemeConfig['tokens']>): void;
  updateLayout(layout: Partial<ThemeConfig['layout']>): void;
  addSection(section: ThemeSection, atIndex?: number): void;
  updateSection(id: string, patch: Partial<ThemeSection>): void;
  removeSection(id: string): void;
  moveSection(id: string, toIndex: number): void;
  /** Copies a section directly below itself, with a fresh id. */
  duplicateSection(id: string): void;
  select(id: string | null): void;
  setActivePage(slug: string | null): void;
  /** Adds a page and switches to it. Returns the slug it was given. */
  addPage(title: string, sections?: ThemeSection[]): string;
  updatePage(slug: string, patch: Partial<Pick<ThemePage, 'title' | 'hidden'>>): void;
  removePage(slug: string): void;
  undo(): void;
  redo(): void;
  setSaving(saving: boolean): void;
  /** Call after a successful save; clears the dirty flag and the history. */
  markSaved(): void;
  reset(): void;
}

/** The section list of a page: the home page's own list, or a page's. */
export function sectionsOf(config: ThemeConfig | null, page: string | null): ThemeSection[] {
  if (!config) return [];
  if (!page) return config.sections;
  return config.pages?.find((p) => p.slug === page)?.sections ?? [];
}

/** Which page holds a section, so an edit made from the preview lands on the right list. */
export function pageOfSection(config: ThemeConfig | null, id: string): string | null | undefined {
  if (!config) return undefined;
  if (config.sections.some((s) => s.id === id)) return null;
  return config.pages?.find((p) => p.sections.some((s) => s.id === id))?.slug;
}

function withSections(config: ThemeConfig, page: string | null, sections: ThemeSection[]): ThemeConfig {
  if (!page) return { ...config, sections };
  return {
    ...config,
    pages: (config.pages ?? []).map((p) => (p.slug === page ? { ...p, sections } : p)),
  };
}

/** Applies `fn` to whichever list holds section `id`. */
function onListOf(
  config: ThemeConfig,
  id: string,
  fn: (sections: ThemeSection[]) => ThemeSection[],
): ThemeConfig {
  const page = pageOfSection(config, id);
  if (page === undefined) return config;
  return withSections(config, page, fn(sectionsOf(config, page)));
}

/** Every section id in the document, across all pages. */
function allIds(config: ThemeConfig): Set<string> {
  return new Set([...config.sections, ...(config.pages ?? []).flatMap((p) => p.sections)].map((s) => s.id));
}

export function uniqueId(config: ThemeConfig, base: string): string {
  const ids = allIds(config);
  const stem = base.replace(/-copy(-\d+)?$/, '');
  let n = 1;
  let candidate = `${stem}-copy`;
  while (ids.has(candidate)) candidate = `${stem}-copy-${++n}`;
  return candidate;
}

/** "About us" → "about-us", made unique among the theme's pages. */
export function pageSlug(config: ThemeConfig, title: string): string {
  const base =
    title
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32) || 'page';
  const taken = new Set((config.pages ?? []).map((p) => p.slug));
  let slug = base;
  let n = 2;
  while (taken.has(slug)) slug = `${base}-${n++}`;
  return slug;
}

/**
 * Whether two theme documents are the same.
 *
 * <p>`dirty` used to be set to `true` by undo as well as by every edit, so undoing your way back
 * to the published document still claimed there were unpublished changes and left Publish
 * enabled — the owner then republished an identical theme just to clear the badge. Comparing the
 * draft against `saved` is the only definition of "changed" that survives an undo.
 */
function sameConfig(a: ThemeConfig | null, b: ThemeConfig | null): boolean {
  if (!a || !b) return a === b;
  return JSON.stringify(a) === JSON.stringify(b);
}

function clone(config: ThemeConfig | null): ThemeConfig | null {
  return config ? (structuredClone(config) as ThemeConfig) : null;
}

export const useThemeEditor = create<ThemeEditorState>()((set, get) => {
  /**
   * Every edit goes through here: snapshot for undo, apply, recompute dirty. Before, each action
   * repeated the history bookkeeping and set `dirty: true` unconditionally, so an edit that changed
   * nothing still lit "Unpublished changes".
   */
  function edit(apply: (draft: ThemeConfig) => ThemeConfig, extra: Partial<ThemeEditorState> = {}) {
    const { draft, saved, past } = get();
    if (!draft) return;
    const next = apply(draft);
    if (next === draft) return;
    set({
      past: [...past, clone(draft)!].slice(-HISTORY_LIMIT),
      future: [],
      draft: next,
      dirty: !sameConfig(next, saved),
      ...extra,
    });
  }

  return {
    draft: null,
    saved: null,
    past: [],
    future: [],
    selectedSectionId: null,
    activePage: null,
    dirty: false,
    saving: false,

    load(config) {
      const normalised = config ? { ...config, pages: config.pages ?? [] } : null;
      set({
        draft: clone(normalised),
        saved: clone(normalised),
        past: [],
        future: [],
        selectedSectionId: null,
        activePage: null,
        dirty: false,
      });
    },

    updateTokens(tokens) {
      edit((draft) => ({ ...draft, tokens: { ...draft.tokens, ...tokens } }));
    },

    updateLayout(layout) {
      edit((draft) => ({ ...draft, layout: { ...draft.layout, ...layout } }));
    },

    addSection(section, atIndex) {
      const page = get().activePage;
      edit(
        (draft) => {
          const sections = [...sectionsOf(draft, page)];
          sections.splice(atIndex ?? sections.length, 0, section);
          return withSections(draft, page, sections);
        },
        { selectedSectionId: section.id },
      );
    },

    updateSection(id, patch) {
      edit((draft) => onListOf(draft, id, (list) => list.map((s) => (s.id === id ? { ...s, ...patch } : s))));
    },

    removeSection(id) {
      const selected = get().selectedSectionId;
      edit((draft) => onListOf(draft, id, (list) => list.filter((s) => s.id !== id)), {
        selectedSectionId: selected === id ? null : selected,
      });
    },

    moveSection(id, toIndex) {
      edit((draft) =>
        onListOf(draft, id, (list) => {
          const from = list.findIndex((s) => s.id === id);
          if (from === -1) return list;
          const sections = [...list];
          const [moved] = sections.splice(from, 1);
          if (!moved) return list;
          sections.splice(Math.max(0, Math.min(toIndex, sections.length)), 0, moved);
          return sections;
        }),
      );
    },

    duplicateSection(id) {
      const draft = get().draft;
      if (!draft) return;
      const copyId = uniqueId(draft, id);
      edit(
        (d) =>
          onListOf(d, id, (list) => {
            const index = list.findIndex((s) => s.id === id);
            const original = list[index];
            if (!original) return list;
            const copy = { ...(structuredClone(original) as ThemeSection), id: copyId };
            const sections = [...list];
            sections.splice(index + 1, 0, copy);
            return sections;
          }),
        { selectedSectionId: copyId },
      );
    },

    select(id) {
      // Selecting a section on another page (from the preview, or a search) follows it there.
      const page = id ? pageOfSection(get().draft, id) : undefined;
      set(page === undefined ? { selectedSectionId: id } : { selectedSectionId: id, activePage: page });
    },

    setActivePage(slug) {
      set({ activePage: slug, selectedSectionId: null });
    },

    addPage(title, sections = []) {
      const draft = get().draft;
      if (!draft) return '';
      const slug = pageSlug(draft, title);
      edit(
        (d) => ({ ...d, pages: [...(d.pages ?? []), { slug, title: title.trim() || 'New page', sections }] }),
        { activePage: slug, selectedSectionId: null },
      );
      return slug;
    },

    updatePage(slug, patch) {
      edit((draft) => ({
        ...draft,
        pages: (draft.pages ?? []).map((p) => (p.slug === slug ? { ...p, ...patch } : p)),
      }));
    },

    removePage(slug) {
      const active = get().activePage;
      edit((draft) => ({ ...draft, pages: (draft.pages ?? []).filter((p) => p.slug !== slug) }), {
        activePage: active === slug ? null : active,
        selectedSectionId: null,
      });
    },

    undo() {
      const { past, draft } = get();
      const previous = past[past.length - 1];
      if (!previous) return;
      set((state) => ({
        past: state.past.slice(0, -1),
        future: draft ? [...state.future, draft] : state.future,
        draft: previous,
        dirty: !sameConfig(previous, state.saved),
        // An undo can remove the page being edited; fall back to home rather than an empty list.
        activePage:
          state.activePage && !(previous.pages ?? []).some((p) => p.slug === state.activePage)
            ? null
            : state.activePage,
      }));
    },

    redo() {
      const { future, draft } = get();
      const next = future[future.length - 1];
      if (!next) return;
      set((state) => ({
        past: draft ? [...state.past, draft] : state.past,
        future: state.future.slice(0, -1),
        draft: next,
        dirty: !sameConfig(next, state.saved),
        activePage:
          state.activePage && !(next.pages ?? []).some((p) => p.slug === state.activePage)
            ? null
            : state.activePage,
      }));
    },

    setSaving(saving) {
      set({ saving });
    },

    markSaved() {
      set({ saved: clone(get().draft), dirty: false, past: [], future: [] });
    },

    reset() {
      set({
        draft: clone(get().saved),
        past: [],
        future: [],
        dirty: false,
        selectedSectionId: null,
        activePage: null,
      });
    },
  };
});
