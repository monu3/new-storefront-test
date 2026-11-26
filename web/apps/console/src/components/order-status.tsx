import { cn } from '@store-app/ui';

/** Order status as a pill with a coloured dot: amber waits on you, blue to violet is in motion,
 *  green is done, red has gone wrong. Each status gets its own hue so the board reads at a glance. */
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const styles: Record<string, { pill: string; dot: string; label: string }> = {
    PENDING: { pill: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-500', label: 'Pending' },
    ACCEPTED: { pill: 'bg-sky-50 text-sky-800 ring-sky-200', dot: 'bg-sky-500', label: 'Accepted' },
    PROCESSING: { pill: 'bg-indigo-50 text-indigo-800 ring-indigo-200', dot: 'bg-indigo-500', label: 'Processing' },
    SHIPPED: { pill: 'bg-violet-50 text-violet-800 ring-violet-200', dot: 'bg-violet-500', label: 'Shipped' },
    DELIVERED: { pill: 'bg-emerald-50 text-emerald-800 ring-emerald-200', dot: 'bg-emerald-500', label: 'Delivered' },
    CANCELLED: { pill: 'bg-red-50 text-red-700 ring-red-200', dot: 'bg-red-500', label: 'Cancelled' },
  };
  const style = styles[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        style?.pill ?? 'bg-muted text-muted-foreground ring-border',
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', style?.dot ?? 'bg-muted-foreground')} aria-hidden />
      {style?.label ?? status}
    </span>
  );
}

/** The human label for an order status, for places that print it as text. */
export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status.charAt(0) + status.slice(1).toLowerCase();
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  PROCESSING: 'Processing',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};
