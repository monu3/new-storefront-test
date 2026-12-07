import { useEffect, useMemo, useRef, useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { Navigate } from 'react-router-dom';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronsUpDown,
  CircleHelp,
  CreditCard,
  ExternalLink,
  Gauge,
  Image,
  Landmark,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Menu as MenuIcon,
  PackageX,
  PanelLeftClose,
  PanelLeftOpen,
  Percent,
  Plus,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Terminal,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';

import { APP_ROLE, readEnv, resolveConsoleUser } from '@store-app/auth';
import type { AuthAdapter } from '@store-app/auth';
import { authorizedFetch } from '@store-app/auth';
import type { Dashboard } from '@store-app/api-client';
import { Avatar, Separator as UiSeparator } from '@store-app/ui';
import { cn } from '@store-app/ui';

/**
 * The console shell.
 *
 * <p>The visual language is a dark operator workspace: a persistent rail for identity and
 * navigation, a quiet top strip for global search and alerts, and a canvas that belongs to the
 * page. The rail is deliberately calmer than the content — it should be possible to ignore it.
 *
 * <p><b>One data fetch for the whole shell.</b> The shop name, slug and follower count appear in
 * the sidebar on every screen, so fetching them per page would be a request the user cannot see
 * and the network cannot avoid. It is fetched once here.
 */
export function AppShell({ auth }: { auth: AuthAdapter }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(() => resolveConsoleUser(auth.getSession()));
  const [profileOpen, setProfileOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [storeMenuOpen, setStoreMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeResult, setActiveResult] = useState(0);
  // The sidebar is a drawer below `lg`. Navigating closes it, so tapping a link on a phone lands
  // on the page rather than leaving the menu covering it.
  const [navOpen, setNavOpen] = useState(false);
  // The rail collapses to icons on desktop. Remembered because it is a workspace preference,
  // not a transient piece of page state.
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem('store.console.rail') === 'collapsed';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('store.console.rail', collapsed ? 'collapsed' : 'expanded');
    } catch {
      // Private mode or a blocked storage partition. The preference is cosmetic.
    }
  }, [collapsed]);

  useEffect(() => {
    setNavOpen(false);
    setHelpOpen(false);
    setProfileOpen(false);
    setNotificationsOpen(false);
    setStoreMenuOpen(false);
    setSearchOpen(false);
    setQuery('');
  }, [location.pathname]);

  useEffect(() => {
    let cancelled = false;
    void auth
      .init()
      .then((authenticated) => {
        if (cancelled) return;
        setUser(resolveConsoleUser(auth.getSession()));
        setReady(true);
        if (!authenticated) navigate('/login');
      })
      .catch((error: unknown) => {
        // Failing closed to /login. An adapter that cannot initialise has no session to vouch for,
        // and treating that as signed in would render a shell full of links that all 403.
        console.error('[auth] initialisation failed', error);
        if (cancelled) return;
        setReady(true);
        navigate('/login');
      });
    // StrictMode remounts effects in development; without this, setState runs after unmount.
    return () => {
      cancelled = true;
    };
  }, [auth, navigate]);

  /**
   * Whether this account owns a shop, and whether it has finished signing up.
   *
   * <p><b>The gate is ownership, not the SHOP role.</b> Those are different questions and the
   * token answers only the second. An administrator who also holds SHOP — which is a normal
   * configuration — passes a role check and owns nothing, so a role-gated query fires for a shop
   * that does not exist and every admin screen carries a background 403.
   */
  const isShopRoleHolder = user.session.roles.includes(APP_ROLE.SHOP);

  const { data: shopMe } = useQuery({
    queryKey: ['shop', 'me'],
    queryFn: async () => {
      const response = await authorizedFetch(auth, '/api/v1/shop/me');
      if (!response.ok) throw new Error(await response.text());
      return (await response.json()) as { owned: boolean; profileComplete: boolean };
    },
    enabled: isShopRoleHolder,
    staleTime: 60_000,
  });

  /** True when there is a shop behind the account, whatever the roles say. */
  const ownsShop = shopMe?.owned === true;

  /**
   * Whether to bounce this owner to the sign-up step.
   *
   * <p><b>Only on shop routes, and never onto the sign-up page itself.</b> An owner who has just
   * signed up must not be redirected straight back to the form they submitted. Unknown is treated
   * as "not yet", so the guard holds while the query is in flight; the cost is a redirect that
   * resolves in a few hundred milliseconds, the benefit is never showing a dashboard for a shop
   * whose name is still "My shop".
   */
  const needsOnboarding =
    isShopRoleHolder &&
    shopMe?.owned === true &&
    shopMe.profileComplete === false &&
    !location.pathname.startsWith('/shop/start');

  const { data: stats } = useQuery({
    queryKey: ['shop-dashboard'],
    queryFn: async () => {
      // authorizedFetch attaches the Bearer token and refreshes it first if it is near expiry.
      const response = await authorizedFetch(auth, '/api/v1/shop/dashboard');
      if (!response.ok) throw new Error(`Dashboard request failed: ${response.status}`);
      return (await response.json()) as Dashboard;
    },
    enabled: user.session.authenticated && ownsShop,
    staleTime: 60_000,
  });

  const isAdmin = user.session.roles.includes(APP_ROLE.ADMIN);
  const groups = isAdmin ? ADMIN_GROUPS : SHOP_GROUPS;
  const path = location.pathname;
  const nav = useMemo(() => {
    const items = groups.flatMap((group) => group.items);
    // Settings is rendered at the foot of the rail, outside the groups, but it still has to
    // participate in "which item is the current page" or Home stays lit on /shop/settings.
    if (!isAdmin) items.push({ to: '/shop/settings', label: 'Settings', icon: Settings });
    return items;
  }, [groups, isAdmin]);

  const commandItems = useMemo(() => {
    const items: NavItem[] = [...nav];
    if (!isAdmin && ownsShop) {
      items.unshift({ to: '/shop/products/new', label: 'New product', icon: Plus });
    }
    return items;
  }, [isAdmin, nav, ownsShop]);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return commandItems;
    return commandItems.filter((item) => item.label.toLowerCase().includes(needle));
  }, [commandItems, query]);

  useEffect(() => {
    setActiveResult(0);
  }, [query, searchOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((open) => !open);
        setQuery('');
      }
      if (event.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background text-sm text-muted-foreground">
        Loading your workspace…
      </div>
    );
  }
  if (!user.session.authenticated) return <p className="p-8">Redirecting to sign in…</p>;

  if (needsOnboarding) {
    return <Navigate to="/shop/start" replace />;
  }

  const storefrontUrl = `${readEnv('VITE_STOREFRONT_URL') ?? 'http://localhost:3000'}/s/${stats?.shopSlug ?? ''}`;

  const openSearch = () => {
    setQuery('');
    setSearchOpen(true);
  };

  const go = (to: string) => {
    setSearchOpen(false);
    navigate(to);
  };

  return (
    <div className="console-shell flex min-h-dvh" data-collapsed={collapsed || undefined}>
      {/* ------------------------------------------------------------ sidebar */}
      {navOpen ? (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setNavOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] lg:hidden"
        />
      ) : null}

      <aside
        id="console-sidebar"
        className={cn(
          'console-rail fixed inset-y-0 left-0 z-50 flex shrink-0 flex-col transition-[width,transform] duration-200',
          collapsed ? 'lg:w-[72px]' : 'lg:w-[248px]',
          'w-[248px]',
          'lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0',
          navOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full',
        )}
      >
        {/* Brand */}
        <div
          className={cn(
            'flex h-16 shrink-0 items-center gap-2.5 px-4',
            collapsed && 'lg:justify-center lg:px-0',
          )}
        >
          <Link
            to={isAdmin ? '/admin' : '/shop'}
            aria-label="store.app home"
            className="flex min-w-0 items-center gap-2.5"
          >
            <span className="console-brand-mark grid size-7 shrink-0 place-items-center rounded-[9px] text-white">
              <Store className="size-[15px]" aria-hidden />
            </span>
            <span
              className={cn(
                'console-wordmark truncate text-[15px] font-semibold tracking-[-0.03em] text-foreground',
                collapsed && 'lg:hidden',
              )}
            >
              store.app
            </span>
          </Link>
          <button
            type="button"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed((value) => !value)}
            className="ml-auto hidden size-7 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground lg:grid"
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4" aria-hidden />
            ) : (
              <PanelLeftClose className="size-4" aria-hidden />
            )}
          </button>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setNavOpen(false)}
            className="ml-auto grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-white/5 hover:text-foreground lg:hidden"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        {/* Store switcher */}
        <div className={cn('px-3 pb-2', collapsed && 'lg:px-2')}>
          <div className="relative">
            <button
              type="button"
              aria-label={`Switch store. Current store: ${ownsShop ? (stats?.shopName ?? 'your shop') : 'platform'}`}
              aria-expanded={storeMenuOpen}
              onClick={() => {
                setStoreMenuOpen((open) => !open);
                setProfileOpen(false);
                setHelpOpen(false);
              }}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.025] p-2 text-left transition-colors hover:border-white/[0.12] hover:bg-white/[0.05]',
                collapsed && 'lg:justify-center lg:border-transparent lg:bg-transparent lg:p-0',
              )}
            >
              <span className="relative grid size-8 shrink-0 place-items-center rounded-[9px] bg-primary/15 text-primary">
                {ownsShop ? (
                  <Store className="size-4" aria-hidden />
                ) : (
                  <ShieldCheck className="size-4" aria-hidden />
                )}
                {ownsShop ? (
                  <span
                    className={cn(
                      'absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-[hsl(var(--frame))]',
                      stats?.verified ? 'bg-success' : 'bg-warning',
                    )}
                    title={stats?.verified ? 'Verified shop' : 'Not verified yet'}
                  />
                ) : null}
              </span>
              <span className={cn('min-w-0 flex-1', collapsed && 'lg:hidden')}>
                <span className="block truncate text-[13px] font-medium text-foreground">
                  {ownsShop ? (stats?.shopName ?? 'Your shop') : 'Platform console'}
                </span>
                <span className="block truncate text-[11px] text-muted-foreground">
                  {ownsShop ? (stats?.shopSlug ? `${stats.shopSlug}.store.app` : 'No domain yet') : 'Operator workspace'}
                </span>
              </span>
              <ChevronsUpDown
                className={cn('size-3.5 shrink-0 text-muted-foreground', collapsed && 'lg:hidden')}
                aria-hidden
              />
            </button>

            {storeMenuOpen ? (
              <Menu
                onClose={() => setStoreMenuOpen(false)}
                className={cn(
                  'absolute top-full z-40 mt-2 w-64',
                  collapsed ? 'left-0 lg:left-14' : 'left-0',
                )}
              >
                <div className="px-3 py-2">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                    {ownsShop ? 'Current store' : 'Workspace'}
                  </p>
                  <p className="mt-1 truncate text-sm font-medium">
                    {ownsShop ? (stats?.shopName ?? 'Your shop') : 'Platform console'}
                  </p>
                </div>
                <UiSeparator />
                {ownsShop ? (
                  <MenuItem
                    onClick={() => {
                      setStoreMenuOpen(false);
                      navigate('/shop/theme');
                    }}
                  >
                    <Sparkles className="size-4" aria-hidden />
                    Appearance
                  </MenuItem>
                ) : null}
                <MenuItem
                  onClick={() => {
                    setStoreMenuOpen(false);
                    navigate(isAdmin ? '/admin' : '/shop/settings');
                  }}
                >
                  <Settings className="size-4" aria-hidden />
                  {isAdmin ? 'Admin overview' : 'Store settings'}
                </MenuItem>
                {ownsShop ? (
                  <MenuItem
                    onClick={() => {
                      setStoreMenuOpen(false);
                      window.open(storefrontUrl, '_blank', 'noopener');
                    }}
                  >
                    <ExternalLink className="size-4" aria-hidden />
                    Visit storefront
                  </MenuItem>
                ) : null}
              </Menu>
            ) : null}
          </div>

          {ownsShop ? (
            <a
              href={storefrontUrl}
              target="_blank"
              rel="noreferrer"
              className={cn(
                'mt-1 flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] text-muted-foreground transition-colors hover:bg-white/[0.04] hover:text-foreground',
                collapsed && 'lg:hidden',
              )}
            >
              <ExternalLink className="size-3.5" aria-hidden />
              Visit store
            </a>
          ) : null}
        </div>

        {/* Navigation */}
        <nav
          aria-label="Console"
          className={cn('console-rail-scroll flex-1 overflow-y-auto px-3 pb-3', collapsed && 'lg:px-3')}
        >
          {groups.map((group) => (
            <div key={group.label} className="mt-4 first:mt-1">
              <p className={cn('console-nav-label px-2.5 pb-1.5', collapsed && 'lg:hidden')}>
                {group.label}
              </p>
              {collapsed ? <div className="mx-auto mb-2 hidden h-px w-6 bg-white/[0.07] lg:block" /> : null}
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    icon={item.icon}
                    label={item.label}
                    collapsed={collapsed}
                    active={isNavActive(item, nav, path)}
                  />
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom */}
        <div className={cn('shrink-0 border-t border-white/[0.07] p-3', collapsed && 'lg:px-3')}>
          {ownsShop && !isAdmin ? (
            <div
              className={cn(
                'mb-3 rounded-xl border border-primary/20 bg-primary/[0.08] p-3',
                collapsed && 'lg:hidden',
              )}
            >
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-primary" aria-hidden />
                <p className="text-[12px] font-medium text-foreground">Unlock more</p>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                More products, lower commission and priority support.
              </p>
              <Link
                to="/shop/billing"
                className="mt-2.5 inline-flex h-7 items-center rounded-full bg-primary px-3 text-[11px] font-medium text-primary-foreground"
              >
                Upgrade plan
              </Link>
            </div>
          ) : null}

          {!isAdmin ? (
            <NavLink
              to="/shop/settings"
              icon={Settings}
              label="Settings"
              collapsed={collapsed}
              active={isNavActive({ to: '/shop/settings', label: 'Settings', icon: Settings }, nav, path)}
            />
          ) : null}

          <div className="relative mt-0.5">
            <button
              type="button"
              aria-label="Help"
              aria-expanded={helpOpen}
              onClick={() => {
                setHelpOpen((open) => !open);
                setProfileOpen(false);
                setNotificationsOpen(false);
              }}
              className={cn(
                'console-nav-link w-full',
                collapsed && 'lg:justify-center lg:px-0',
              )}
            >
              <CircleHelp className="size-4 shrink-0" aria-hidden />
              <span className={cn('truncate', collapsed && 'lg:hidden')}>Help &amp; shortcuts</span>
            </button>
            {helpOpen ? (
              <Menu
                onClose={() => setHelpOpen(false)}
                className={cn('absolute bottom-full z-40 mb-2 w-60', collapsed ? 'left-0 lg:left-14' : 'left-0')}
              >
                <MenuItem onClick={() => { setHelpOpen(false); openSearch(); }}>
                  <Search className="size-4" aria-hidden />
                  Search &amp; shortcuts
                  <span className="ml-auto font-mono text-[10px] text-muted-foreground">⌘K</span>
                </MenuItem>
                <MenuItem onClick={() => { setHelpOpen(false); window.location.href = 'mailto:support@store.app'; }}>
                  <LifeBuoy className="size-4" aria-hidden />
                  Contact support
                </MenuItem>
              </Menu>
            ) : null}
          </div>

          <div className="relative mt-1">
            <button
              type="button"
              aria-label={`Account menu for ${user.session.fullName ?? 'this account'}`}
              aria-expanded={profileOpen}
              onClick={() => {
                setProfileOpen((open) => !open);
                setHelpOpen(false);
                setNotificationsOpen(false);
              }}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-xl p-2 text-left transition-colors hover:bg-white/[0.05]',
                collapsed && 'lg:justify-center lg:p-0',
              )}
            >
              <Avatar className="size-8 shrink-0 bg-primary/15 text-primary">
                <Store className="size-4" aria-hidden />
              </Avatar>
              <span className={cn('min-w-0 flex-1', collapsed && 'lg:hidden')}>
                <span className="block truncate text-[12.5px] font-medium text-foreground">
                  {user.session.fullName ?? 'Account'}
                </span>
                <span className="block truncate text-[11px] text-muted-foreground">
                  {user.session.email}
                </span>
              </span>
              <ChevronsUpDown
                className={cn('size-3.5 shrink-0 text-muted-foreground', collapsed && 'lg:hidden')}
                aria-hidden
              />
            </button>

            {profileOpen ? (
              <Menu
                onClose={() => setProfileOpen(false)}
                className={cn('absolute bottom-full z-40 mb-2 w-72', collapsed ? 'left-0 lg:left-14' : 'left-0')}
              >
                <div className="flex items-center gap-3 px-3 py-3">
                  <Avatar className="size-10 bg-primary/15 text-primary">
                    <Store className="size-4" aria-hidden />
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{user.session.fullName ?? 'Account'}</p>
                    <p className="truncate text-xs text-muted-foreground">{user.session.email}</p>
                  </div>
                </div>
                <UiSeparator />
                {ownsShop ? (
                  <div className="flex items-center justify-between px-3 py-2.5">
                    <span className="text-sm">Shop status</span>
                    {/* A switch reads as a setting the owner can change; verification is decided
                        by the platform. Show the state, not a control that would undo itself. */}
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset',
                        stats?.verified
                          ? 'bg-success/10 text-success ring-success/20'
                          : 'bg-white/[0.04] text-muted-foreground ring-white/10',
                      )}
                    >
                      {stats?.verified ? <ShieldCheck className="size-3" aria-hidden /> : null}
                      {stats?.verified ? 'Verified' : 'Unverified'}
                    </span>
                  </div>
                ) : null}
                <MenuItem
                  onClick={() => {
                    setProfileOpen(false);
                    navigate(isAdmin ? '/admin' : '/shop/settings');
                  }}
                >
                  <Settings className="size-4" aria-hidden />
                  Settings
                </MenuItem>
                <UiSeparator />
                <MenuItem
                  danger
                  onClick={async () => {
                    setProfileOpen(false);
                    await auth.logout();
                    navigate('/login');
                  }}
                >
                  <span className="flex items-center gap-2">
                    <span className="grid size-7 place-items-center rounded-md bg-destructive/10 text-destructive">
                      <LogOut className="size-4" aria-hidden />
                    </span>
                    Sign out
                  </span>
                </MenuItem>
              </Menu>
            ) : null}
          </div>
        </div>
      </aside>

      {/* ------------------------------------------------------------ main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 bg-[hsl(var(--canvas))]/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <button
            type="button"
            aria-label="Open menu"
            aria-controls="console-sidebar"
            aria-expanded={navOpen}
            onClick={() => setNavOpen(true)}
            className="console-icon-button grid place-items-center lg:hidden"
          >
            <MenuIcon className="size-4" aria-hidden />
          </button>

          <button
            type="button"
            onClick={openSearch}
            className="console-search hidden w-full max-w-[520px] items-center gap-2 sm:flex"
          >
            <Search className="size-4 shrink-0" aria-hidden />
            <span className="flex-1 truncate text-left text-[13px]">
              {isAdmin ? 'Search shops, people, pages…' : 'Search products, orders, pages…'}
            </span>
            <span className="console-kbd">⌘K</span>
          </button>

          <button
            type="button"
            onClick={openSearch}
            aria-label="Search"
            className="console-icon-button grid place-items-center sm:hidden"
          >
            <Search className="size-4" aria-hidden />
          </button>

          <div className="ml-auto flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
                onClick={() => {
                  setNotificationsOpen((open) => !open);
                  setHelpOpen(false);
                  setProfileOpen(false);
                }}
                className="console-icon-button relative grid place-items-center"
              >
                <Bell className="size-4" aria-hidden />

              </button>
              {notificationsOpen ? (
                <Menu
                  onClose={() => setNotificationsOpen(false)}
                  className="absolute right-0 top-full z-40 mt-2 w-80"
                >
                  <div className="flex items-center justify-between px-3 py-2.5">
                    <p className="text-sm font-medium">Notifications</p>
                    <span className="console-kbd">0 new</span>
                  </div>
                  <UiSeparator />
                  <div className="px-4 py-10 text-center">
                    <span className="mx-auto grid size-9 place-items-center rounded-full bg-white/[0.04] text-muted-foreground">
                      <Bell className="size-4" aria-hidden />
                    </span>
                    <p className="mt-3 text-sm font-medium">You&apos;re all caught up</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      New orders and stock warnings will appear here.
                    </p>
                  </div>
                </Menu>
              ) : null}
            </div>

            <button
              type="button"
              aria-label="Help and keyboard shortcuts"
              onClick={openSearch}
              className="console-icon-button hidden place-items-center sm:grid"
            >
              <CircleHelp className="size-4" aria-hidden />
            </button>
          </div>
        </header>

        <main id="main" className="console-canvas min-w-0 flex-1 px-4 py-7 sm:px-6 sm:py-8 lg:px-8 lg:py-9">
          <div className="mx-auto w-full max-w-[1400px]">
            <Outlet />
          </div>
        </main>
      </div>

      {/* ------------------------------------------------------------ command palette */}
      {searchOpen ? (
        <div
          className="fixed inset-0 z-[80] flex items-start justify-center bg-black/55 px-4 pt-[12vh] backdrop-blur-sm"
          role="presentation"
          onClick={() => setSearchOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search the console"
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/[0.1] bg-[hsl(var(--popover))] shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 border-b border-white/[0.07] px-4">
              <Search className="size-4 text-muted-foreground" aria-hidden />
              <input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault();
                    setActiveResult((index) => Math.min(index + 1, Math.max(results.length - 1, 0)));
                  }
                  if (event.key === 'ArrowUp') {
                    event.preventDefault();
                    setActiveResult((index) => Math.max(index - 1, 0));
                  }
                  if (event.key === 'Enter' && results[activeResult]) {
                    event.preventDefault();
                    go(results[activeResult].to);
                  }
                }}
                placeholder="Search pages and actions…"
                aria-label="Search pages and actions"
                className="h-12 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
              <span className="console-kbd">ESC</span>
            </div>
            <div className="max-h-[320px] overflow-y-auto p-2">
              {results.length === 0 ? (
                <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                  No pages match “{query}”.
                </p>
              ) : (
                results.map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={`${item.to}-${item.label}`}
                      type="button"
                      onMouseEnter={() => setActiveResult(index)}
                      onClick={() => go(item.to)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors',
                        index === activeResult
                          ? 'bg-white/[0.07] text-foreground'
                          : 'text-muted-foreground hover:bg-white/[0.04] hover:text-foreground',
                      )}
                    >
                      <Icon className="size-4 shrink-0" aria-hidden />
                      <span className="flex-1 truncate">{item.label}</span>
                      <span className="font-mono text-[10px] text-muted-foreground">↵</span>
                    </button>
                  );
                })
              )}
            </div>
            <div className="flex items-center gap-4 border-t border-white/[0.07] px-4 py-2.5 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="console-kbd">↑↓</span> navigate
              </span>
              <span className="flex items-center gap-1.5">
                <span className="console-kbd">↵</span> open
              </span>
              <span className="ml-auto flex items-center gap-1.5">
                <span className="console-kbd">⌘K</span> toggle
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

// -------------------------------------------------------------------------- pieces

/**
 * Whether a nav item is the current page.
 *
 * <p>The root item (`/shop`, `/admin`) is a prefix of every other item, so a plain prefix match
 * lit "Home" on every screen alongside the real one. An item is active only when no longer item
 * matches the path more specifically.
 */
function isNavActive(item: NavItem, all: NavItem[], path: string): boolean {
  const matches = (node: NavItem) => path === node.to || path.startsWith(`${node.to}/`);
  if (!matches(item)) return false;
  return !all.some((other) => other.to.length > item.to.length && matches(other));
}

function NavLink({
  to,
  icon: Icon,
  label,
  active,
  collapsed,
}: {
  to: string;
  icon: typeof Gauge;
  label: string;
  active: boolean;
  collapsed: boolean;
}) {
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      title={collapsed ? label : undefined}
      className={cn('console-nav-link', collapsed && 'lg:justify-center lg:px-0')}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      <span className={cn('truncate', collapsed && 'lg:hidden')}>{label}</span>
    </Link>
  );
}

/** A dropdown panel. Closes on outside click or Escape. */
function Menu({
  children,
  className,
  onClose,
}: {
  children: React.ReactNode;
  className?: string;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    // The toggle button lives outside the panel, so a click on it closes here and the button's own
    // handler would reopen it; ignoring clicks inside the panel's parent avoids that bounce.
    const onPointer = (event: PointerEvent) => {
      const host = ref.current?.parentElement;
      if (host && !host.contains(event.target as Node)) onClose();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      role="menu"
      className={cn('z-40 overflow-hidden rounded-xl border bg-popover p-1 shadow-xl', className)}
    >
      {children}
    </div>
  );
}

function MenuItem({
  children,
  onClick,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-white/[0.06]',
        danger && 'text-destructive',
      )}
    >
      {children}
    </button>
  );
}

// -------------------------------------------------------------------------- nav

interface NavItem {
  to: string;
  label: string;
  icon: typeof Gauge;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const SHOP_GROUPS: NavGroup[] = [
  {
    label: 'Shop',
    items: [
      { to: '/shop', label: 'Home', icon: Gauge },
      { to: '/shop/orders', label: 'Orders', icon: ShoppingBag },
      { to: '/shop/products', label: 'Products', icon: LayoutGrid },
      { to: '/shop/audience', label: 'Audience', icon: Users },
      { to: '/shop/returns', label: 'Returns', icon: PackageX },
    ],
  },
  {
    label: 'Grow',
    items: [
      { to: '/shop/discounts', label: 'Discounts', icon: Percent },
      { to: '/shop/media', label: 'Media', icon: Image },
      { to: '/shop/theme', label: 'Appearance', icon: Sparkles },
      { to: '/shop/billing', label: 'Plan & billing', icon: CreditCard },
    ],
  },
];

const ADMIN_GROUPS: NavGroup[] = [
  {
    label: 'Platform',
    items: [
      { to: '/admin', label: 'Overview', icon: Gauge },
      { to: '/admin/wallet', label: 'Wallet approvals', icon: Landmark },
      { to: '/admin/shops', label: 'Shops', icon: Store },
      { to: '/admin/users', label: 'People', icon: Users },
    ],
  },
  {
    label: 'Insights',
    items: [
      { to: '/admin/revenue', label: 'Revenue', icon: TrendingUp },
      { to: '/admin/reports', label: 'Reports', icon: LayoutGrid },
      { to: '/admin/plans', label: 'Plans', icon: CreditCard },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/admin/support', label: 'Support', icon: LifeBuoy },
      { to: '/admin/audit', label: 'Audit log', icon: ScrollText },
      { to: '/admin/explorer', label: 'Data explorer', icon: Terminal },
    ],
  },
];
