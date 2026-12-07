import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { authorizedFetch, readEnv, resolveConsoleUser } from '@store-app/auth';
import type { AuthAdapter } from '@store-app/auth';
import type { Dashboard } from '@store-app/api-client';
import { Badge, Button, Card, CardContent, Skeleton, cn } from '@store-app/ui';
import { AlertTriangle, ArrowUpRight, Check } from 'lucide-react';

import { PageHeader } from '../components/page-header';

/**
 * The shop dashboard (Phase 4).
 *
 * <p>Charts replicated from the reference application: a grouped revenue bar chart and a monthly
 * sales line, with the same palette and axis treatment.
 *
 * <p><b>Every figure comes from the shop's own orders.</b> Nothing is seeded. A shop with no sales
 * sees zeros and flat charts, which is the truth — and an owner who mistakes invented numbers for
 * real ones will price against them.
 */

/**
 * Chart series, taken from the palette rather than from the reference project's terracotta and
 * teal. Those two read as a different product sitting inside this one: the bar was the loudest
 * thing on the dashboard and it was the only element not drawn from the coffee family.
 */
const SERIES = ['hsl(var(--primary))', 'hsl(var(--success))'];

/** Recharts needs concrete values for the tooltip; these mirror the console tokens. */
const TOOLTIP_STYLE = {
  background: 'hsl(var(--popover))',
  border: '1px solid hsl(var(--border))',
  borderRadius: 12,
  boxShadow: '0 24px 60px -24px rgba(0,0,0,.9)',
  color: 'hsl(var(--foreground))',
  fontSize: 12,
  padding: '8px 10px',
};
const AXIS_TICK = { fill: 'hsl(var(--muted-foreground))', fontSize: 11 };

export function ShopDashboard({ auth }: { auth: AuthAdapter }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['shop-dashboard'],
    queryFn: async () => {
      const response = await authorizedFetch(auth, '/api/v1/shop/dashboard');
      if (!response.ok) throw new Error(`Dashboard request failed: ${response.status}`);
      return (await response.json()) as Dashboard;
    },
    staleTime: 60_000,
  });

  if (isLoading) return <DashboardSkeleton />;

  if (error) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="font-medium">Could not load your dashboard</p>
          <p className="mt-1 text-sm text-muted-foreground">{error.message}</p>
        </CardContent>
      </Card>
    );
  }
  if (!data) return null;

  const firstName = (resolveConsoleUser(auth.getSession()).session.fullName ?? '')
    .trim()
    .split(/\s+/)[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const name = firstName ? firstName.charAt(0).toUpperCase() + firstName.slice(1) : 'there';
  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const storefrontUrl = `${readEnv('VITE_STOREFRONT_URL') ?? 'http://localhost:3000'}/s/${data.shopSlug}`;

  const setupSteps = [
    {
      title: 'Create your shop',
      description: 'Your workspace, name and slug are ready.',
      done: true,
      href: '/shop/settings',
    },
    {
      title: 'Add your first product',
      description: 'A title, a price and at least one image.',
      done: data.products > 0,
      href: '/shop/products/new',
    },
    {
      title: 'Publish something',
      description: 'Draft products are invisible to customers.',
      done: data.publishedProducts > 0,
      href: '/shop/products?status=ACTIVE',
    },
    {
      title: 'Take your first order',
      description: 'Share the store link and watch it arrive.',
      done: data.sales > 0,
      href: '/shop/orders',
    },
  ];
  const setupDone = setupSteps.filter((step) => step.done).length;
  const setupComplete = setupDone === setupSteps.length;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={today}
        title={`${greeting}, ${name}.`}
        description="Here is what is happening with your shop today — orders, revenue and the things waiting on you."
        actions={
          <>
            <Button asChild variant="outline">
              <a href={storefrontUrl} target="_blank" rel="noreferrer">
                Visit store
              </a>
            </Button>
            <Button asChild>
              <a href="/shop/products/new">Add product</a>
            </Button>
          </>
        }
      />

      {!setupComplete ? (
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            <div className="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <Badge className="console-accent-text bg-primary/15 ring-1 ring-inset ring-primary/25">
                    Get started
                  </Badge>
                  <span className="text-[11px] text-muted-foreground">
                    {setupDone} of {setupSteps.length} done
                  </span>
                </div>
                <h2 className="mt-3 font-heading text-[20px] font-medium tracking-[-0.02em]">
                  Let&apos;s get {data.shopName} selling
                </h2>
                <p className="mt-1 text-[12.5px] text-muted-foreground">
                  Four small steps between this dashboard and a real order.
                </p>
                <div className="mt-4 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-500"
                    style={{ width: `${Math.round((setupDone / setupSteps.length) * 100)}%` }}
                  />
                </div>
              </div>
              <div className="hidden size-16 shrink-0 place-items-center rounded-2xl border border-primary/20 bg-primary/[0.08] text-primary sm:grid">
                <ArrowUpRight className="size-6" aria-hidden />
              </div>
            </div>
            <ul className="grid border-t border-white/[0.06] sm:grid-cols-2">
              {setupSteps.map((step, index) => (
                <li
                  key={step.title}
                  className="border-b border-white/[0.06] last:border-b-0 sm:odd:border-r sm:[&:nth-last-child(-n+2)]:border-b-0"
                >
                  <a
                    href={step.href}
                    className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-white/[0.025]"
                  >
                    <span
                      className={cn(
                        'grid size-6 shrink-0 place-items-center rounded-full border text-[10px] font-medium',
                        step.done
                          ? 'border-success/30 bg-success/15 text-success'
                          : 'border-white/10 text-muted-foreground',
                      )}
                    >
                      {step.done ? <Check className="size-3" aria-hidden /> : index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          'block truncate text-[13px] font-medium',
                          step.done ? 'text-muted-foreground line-through decoration-white/20' : 'text-foreground',
                        )}
                      >
                        {step.title}
                      </span>
                      <span className="block truncate text-[11.5px] text-muted-foreground">
                        {step.description}
                      </span>
                    </span>
                    <ArrowUpRight
                      className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                      aria-hidden
                    />
                  </a>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      {/* ------------------------------------------------------------ KPI row */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Revenue"
          value={data.totalRevenueDisplay}
          changePct={data.revenueChangePct}
          icon={<span className="text-lg">$</span>}
          testId="stat-revenue"
        />
        <StatCard
          label="Sales"
          value={data.sales.toLocaleString('en-US')}
          changePct={data.salesChangePct}
          icon={<CartIcon />}
          testId="stat-sales"
        />
        <StatCard
          label="New Customers"
          value={data.newCustomers.toLocaleString('en-US')}
          changePct={data.newCustomersChangePct}
          icon={<UsersIcon />}
          testId="stat-customers"
        />
        <StatCard
          label="Products Sold"
          value={data.unitsSold.toLocaleString('en-US')}
          changePct={data.unitsSoldChangePct}
          icon={<BoxIcon />}
          testId="stat-units"
        />
      </div>

      {/* ------------------------------------------------------------ charts */}
      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardContent className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-medium tracking-[-0.01em]">Revenue overview</h2>
                <p className="mt-1 text-[12.5px] text-muted-foreground">Revenue for the last 6 months</p>
              </div>
              <span className="rounded-full border border-white/[0.08] bg-white/[0.025] px-2.5 py-1 text-[10.5px] text-muted-foreground">
                6 months
              </span>
            </div>
            <div className="mt-5 h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.revenueByMonth} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 6" stroke="hsl(0 0% 100% / .06)" vertical={false} />
                  <XAxis dataKey="month" tick={AXIS_TICK} tickLine={false} axisLine={false} />
                  <YAxis
                    tick={AXIS_TICK}
                    tickLine={false}
                    axisLine={false}
                    width={52}
                    // Minor units are rupees-times-100, which would label the axis in paisa.
                    tickFormatter={(v: number) => (v / 100).toLocaleString('en-US')}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    cursor={{ fill: 'hsl(0 0% 100% / .04)' }}
                    formatter={(v: number) => [`Rs. ${(v / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, 'Revenue']}
                  />
                  <Bar dataKey="amountMinor" name="Revenue" fill={SERIES[0]} radius={[4, 4, 0, 0]} maxBarSize={38} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <LowStockCard auth={auth} />
      </div>

      {/* ------------------------------------------------------------ sales trend */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-medium tracking-[-0.01em]">Sales trend</h2>
              <p className="mt-1 text-[12.5px] text-muted-foreground">Monthly sales performance</p>
            </div>
            <span className="rounded-full border border-white/[0.08] bg-white/[0.025] px-2.5 py-1 text-[10.5px] text-muted-foreground">
              Last 6 months
            </span>
          </div>
          <div className="mt-5 h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.salesByMonth} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={SERIES[0]} stopOpacity={0.38} />
                    <stop offset="100%" stopColor={SERIES[0]} stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 6" stroke="hsl(0 0% 100% / .06)" vertical={false} />
                <XAxis dataKey="month" tick={AXIS_TICK} tickLine={false} axisLine={false} />
                <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} width={40} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [`${v} orders`, 'Sales']} />
                <Area
                  type="monotone"
                  dataKey="orders"
                  name="Sales"
                  stroke={SERIES[0]}
                  strokeWidth={2}
                  fill="url(#salesFill)"
                  dot={{ r: 3, fill: SERIES[0], strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: SERIES[0] }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <TrafficSourcesCard />

      {/* ------------------------------------------------------------ action list */}
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Open orders" value={String(data.openOrders)} icon={<CartIcon />} testId="stat-open-orders" />
        <StatCard label="Low stock variants" value={String(data.lowStockVariants)} icon={<BoxIcon />} testId="stat-low-stock" />
        <StatCard
          label="Catalogue"
          value={`${data.publishedProducts} live · ${data.draftProducts} draft`}
          icon={<span className="text-lg">#</span>}
          testId="stat-catalogue"
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------- pieces

function StatCard({
  label,
  value,
  changePct,
  icon,
  testId,
}: {
  label: string;
  value: string;
  changePct?: number | null;
  icon: React.ReactNode;
  testId?: string;
}) {
  return (
    <Card data-testid={testId}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
            {label}
          </p>
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            {icon}
          </span>
        </div>
        <p className="console-numeric mt-4 text-[26px] font-medium leading-none">{value}</p>
        {changePct !== undefined ? <Trend changePct={changePct} /> : null}
      </CardContent>
    </Card>
  );
}

/**
 * The change chip.
 *
 * <p>Renders nothing rather than "0%" when there is no previous period. "0%" would assert no
 * change, and there is no data to have changed from.
 */
function Trend({ changePct }: { changePct: number | null }) {
  if (changePct === null || changePct === undefined) {
    return <p className="mt-3 text-xs text-muted-foreground">No previous period to compare</p>;
  }
  const flat = Math.abs(changePct) < 0.05;
  const up = changePct > 0;
  return (
    <p className="mt-3.5 flex items-center gap-2 text-[11px] text-muted-foreground">
      <span
        className={cn(
          'rounded-full px-2 py-0.5 font-medium tabular-nums',
          flat
            ? 'bg-white/[0.06] text-muted-foreground'
            : up
              ? 'bg-success/10 text-success'
              : 'bg-destructive/10 text-destructive',
        )}
      >
        {flat ? '→ 0%' : `${up ? '↗ +' : '↘ '}${changePct.toFixed(1)}%`}
      </span>
      from last month
    </p>
  );
}

/**
 * Traffic sources, shown honestly as unavailable.
 *
 * <p>The reference renders a donut here. Nothing in this platform records where a visitor came
 * from, so those percentages would have to be invented — and a chart of plausible numbers is
 * more persuasive than a missing one, which is exactly why an owner would make a marketing
 * decision on it. The card keeps its place so the layout matches, and says what is missing.
 */
function TrafficSourcesCard() {
  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <h2 className="text-[15px] font-medium tracking-[-0.01em]">Traffic sources</h2>
        <p className="mt-1 text-[12.5px] text-muted-foreground">Visitor distribution by source</p>
        <div className="mt-5 flex min-h-[140px] flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.09] p-6 text-center">
          <p className="text-sm font-medium">Not tracked yet</p>
          <p className="mt-1 max-w-xs text-xs text-muted-foreground">
            This platform does not record where a visitor came from. Rather than show invented
            percentages, the card stays empty until traffic tracking exists.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-[420px] rounded-xl" />
    </div>
  );
}

// ---------------------------------------------------------------------- low stock

interface LowStockRow {
  productId: string;
  variantId: string;
  variantName: string | null;
  sku: string | null;
  onHand: number;
  reserved: number;
  available: number;
  lowStockThreshold: number;
  lowStock: boolean;
}

/**
 * What is running out, on the dashboard rather than buried in a stock screen.
 *
 * <p>The figure is the server's `available` — on hand minus reserved. Reserved stock is committed
 * to orders that have been placed but not yet accepted, so counting it would tell an owner they
 * have more than they can actually sell.
 *
 * <p><b>A warning, never a rule.</b> Nothing here decides a shop has "too little" of something it
 * intends to restock tomorrow, and no row offers a one-click reorder for a product the shop may not
 * intend to restock at all.
 */
function LowStockCard({ auth }: { auth: AuthAdapter }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['low-stock'],
    queryFn: async () => {
      const response = await authorizedFetch(auth, '/api/v1/shop/stock/low');
      // A failed check must not read as "everything is fine". The endpoint returns the whole
      // warning list in one response, and an error used to be swallowed into an empty array — the
      // one outcome that looks exactly like a healthy shop.
      if (!response.ok) throw new Error(`Stock request failed: ${response.status}`);
      return (await response.json()) as LowStockRow[];
    },
    // The list changes when stock does, not when the owner switches tabs. Re-fetching 1,000 rows
    // on every visit is what made this card sit in its loading state each time.
    staleTime: 5 * 60_000,
    retry: 1,
  });

  // Ordered worst-first so an out-of-stock line is the first thing read.
  const rows = [...(data ?? [])].sort((a, b) => a.available - b.available).slice(0, 6);
  const outOfStock = (data ?? []).filter((r) => r.available <= 0).length;

  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-medium tracking-[-0.01em]">Low stock</h2>
            <p className="mt-1 text-[12.5px] text-muted-foreground">
              {isLoading
                ? 'Checking stock levels…'
                : isError
                  ? 'Stock levels are temporarily unavailable.'
                  : (data ?? []).length === 0
                    ? 'Everything is above its warning level.'
                    : `${(data ?? []).length} item${(data ?? []).length === 1 ? '' : 's'} at or below its threshold${outOfStock ? `, ${outOfStock} out of stock` : ''}.`}
            </p>
          </div>
          {(data ?? []).length > 0 ? (
            <a
              href="/shop/stock"
              className="shrink-0 text-sm text-primary hover:underline"
            >
              Manage stock
            </a>
          ) : null}
        </div>

        {isLoading ? (
          <div className="mt-5 space-y-3" aria-label="Loading stock levels">
            {[0, 1, 2].map((row) => (
              <div key={row} className="flex items-center gap-3">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="ml-auto h-4 w-20" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <p className="mt-5 rounded-xl border border-dashed border-destructive/25 p-4 text-center text-sm text-muted-foreground">
            Refresh the page to try the stock check again.
          </p>
        ) : rows.length === 0 ? (
          <p className="mt-5 rounded-xl border border-dashed border-white/[0.09] p-4 text-center text-sm text-muted-foreground">
            Nothing is running low right now.
          </p>
        ) : (
          <ul className="mt-5 divide-y">
            {rows.map((row) => (
              <li key={row.variantId} className="flex items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {row.variantName || 'Unnamed variant'}
                  </span>
                  {row.sku ? (
                    <span className="block truncate font-mono text-xs text-muted-foreground">
                      {row.sku}
                    </span>
                  ) : null}
                </span>
                <span className="text-xs text-muted-foreground">
                  warn at {row.lowStockThreshold}
                </span>
                <Badge
                  className={
                    row.available <= 0
                      ? 'bg-destructive/10 text-destructive'
                      : row.available <= row.lowStockThreshold
                        ? 'bg-warning/10 text-warning'
                        : 'bg-muted text-muted-foreground'
                  }
                >
                  {row.available <= 0 ? (
                    <>
                      <AlertTriangle className="mr-1 size-3" aria-hidden />
                      Out of stock
                    </>
                  ) : (
                    `${row.available} left`
                  )}
                </Badge>
              </li>
            ))}
          </ul>
        )}

        {rows.length > 0 ? (
          <p className="mt-4 text-xs text-muted-foreground">
            Available is what you can sell now: {rows.length === 1 ? 'this item' : 'these items'}{' '}
            minus stock already reserved for orders you have accepted.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

// Small inline glyphs, so the KPI icons match the reference without a second icon set.
const CartIcon = () => (
  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <path d="M3 4h2l2.4 10.5a2 2 0 0 0 2 1.5h7.7a2 2 0 0 0 2-1.5L21 8H6" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="10" cy="20" r="1.3" />
    <circle cx="18" cy="20" r="1.3" />
  </svg>
);
const UsersIcon = () => (
  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <circle cx="9" cy="8" r="3" />
    <path d="M3 19a6 6 0 0 1 12 0M17 11a2.6 2.6 0 1 0 0-5.2M17.5 19H21a5 5 0 0 0-3.2-4.6" strokeLinecap="round" />
  </svg>
);
const BoxIcon = () => (
  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <path d="M12 2.8 20.5 7v10L12 21.2 3.5 17V7L12 2.8Z" strokeLinejoin="round" />
    <path d="M3.5 7 12 11.3 20.5 7M12 11.3V21.2" strokeLinejoin="round" />
  </svg>
);
