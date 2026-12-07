import type { ReactNode } from 'react';

import { cn } from '@store-app/ui';

/**
 * The title block at the top of a console page.
 *
 * <p>Every page used to provide its own `<h1 className="text-2xl font-semibold">`, which meant
 * the type scale drifted screen by screen. This keeps the heading, supporting sentence and the
 * page-level actions in one place, so a new page inherits the same rhythm as the rest.
 */
export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  className,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  eyebrow?: ReactNode;
  actions?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <header className={cn('flex flex-wrap items-start justify-between gap-x-6 gap-y-4', className)}>
      <div className="min-w-0">
        {eyebrow ? <p className="console-eyebrow mb-2">{eyebrow}</p> : null}
        <h1 className="console-title text-foreground">{title}</h1>
        {description ? <p className="console-subtitle mt-2">{description}</p> : null}
        {children}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
