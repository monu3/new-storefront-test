import { cn } from '@store-app/ui';

/** Order status as a pill with a coloured dot: amber waits on you, blue to violet is in motion,
 *  green is done, red has gone wrong. Each status gets its own hue so the board reads at a glance. */
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const styles: Record<string, { pill: string; dot: string; label: string }> = {
    PENDING: { pill: 'bg-warning/10 text-warning ring-warning/20', dot: 'bg-warning', label: 'Pending' },
    ACCEPTED: { pill: 'console-accent-text bg-primary/10 ring-primary/20', dot: 'bg-primary', label: 'Accepted' },
    PROCESSING: { pill: 'bg-indigo-400/10 text-indigo-300 ring-indigo-400/20', dot: 'bg-indigo-400', label: 'Processing' },
    SHIPPED: { pill: 'bg-violet-400/10 text-violet-300 ring-violet-400/20', dot: 'bg-violet-400', label: 'Shipped' },
    DELIVERED: { pill: 'bg-success/10 text-success ring-success/20', dot: 'bg-success', label: 'Delivered' },
    CANCELLED: { pill: 'bg-destructive/10 text-destructive ring-destructive/20', dot: 'bg-destructive', label: 'Cancelled' },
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
