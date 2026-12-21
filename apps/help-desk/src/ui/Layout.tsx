import type { ReactNode } from 'react';
import { cn } from './cn';

/**
 * Page chrome: an optional eyebrow, a serif title, a line of description,
 * actions on the right, then an optional tab row.
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  tabs,
  className,
  narrow,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  tabs?: ReactNode;
  className?: string;
  narrow?: boolean;
}) {
  return (
    <header className={cn('px-5 pt-6 sm:px-8 sm:pt-8', narrow && 'mx-auto w-full max-w-[1080px]', className)}>
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        <div className="min-w-[min(100%,280px)] flex-1">
          {eyebrow && <div className="mb-1.5 flex min-h-5 items-center gap-1.5 text-meta text-ink-3">{eyebrow}</div>}
          <h1 className="min-w-0 truncate font-display text-[28px] leading-9 text-ink sm:text-display">{title}</h1>
          {description && <p className="mt-1.5 max-w-3xl text-body text-ink-2 text-pretty">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2 pb-1">{actions}</div>}
      </div>
      {tabs && <div className="mt-5 border-b border-line">{tabs}</div>}
    </header>
  );
}

export function PageBody({ children, className, narrow }: { children: ReactNode; className?: string; narrow?: boolean }) {
  return <div className={cn('px-5 py-6 sm:px-8', narrow && 'mx-auto w-full max-w-[1080px]', className)}>{children}</div>;
}

/** A page that scrolls on its own inside the shell. */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('h-full overflow-y-auto', className)}>{children}</div>;
}

export function Card({ children, className, as: As = 'div', padded }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'article'; padded?: boolean }) {
  return <As className={cn('rounded-lg border border-line bg-card shadow-hairline', padded && 'p-5 sm:p-6', className)}>{children}</As>;
}

export function Section({
  title,
  count,
  action,
  children,
  className,
  description,
}: {
  title: ReactNode;
  count?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  description?: ReactNode;
}) {
  return (
    <section className={cn('flex flex-col gap-3', className)}>
      <div className="flex min-h-8 items-center gap-2">
        <h2 className="text-title font-semibold text-ink">{title}</h2>
        {count != null && <span className="tabular text-ui text-ink-3">{count}</span>}
        {description && <span className="hidden truncate text-ui text-ink-3 sm:inline">· {description}</span>}
        {action && <div className="ml-auto flex items-center gap-1">{action}</div>}
      </div>
      {children}
    </section>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('text-micro font-semibold uppercase text-ink-3', className)}>{children}</div>;
}

export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={cn('skeleton', className)} style={style} />;
}

export function ListSkeleton({ rows = 8, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('flex flex-col', className)}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 border-b border-line px-5 py-3.5">
          <Skeleton className="h-7 w-7 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3.5" style={{ width: `${40 + ((i * 37) % 40)}%` }} />
            <Skeleton className="h-3" style={{ width: `${25 + ((i * 23) % 30)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Empty states say what the surface is for and offer the one next step. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  compact,
}: {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center animate-rise-in', compact ? 'px-4 py-10' : 'px-6 py-20', className)}>
      {icon && <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-selected text-accent">{icon}</div>}
      <h3 className={cn('font-display text-ink', compact ? 'text-[22px] leading-7' : 'text-display-sm')}>{title}</h3>
      {description && <div className="mt-1.5 max-w-md text-body text-ink-2 text-pretty">{description}</div>}
      {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}

/** Label/value rows for property panels. */
export function FactRow({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn('grid min-h-9 grid-cols-[104px_minmax(0,1fr)] items-center gap-2', className)}>
      <div className="truncate text-ui text-ink-3">{label}</div>
      <div className="flex min-w-0 items-center">{children}</div>
    </div>
  );
}

/* Tables: a sunken head, 46px rows, hairlines, hover wash. */
export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('overflow-x-auto rounded-lg border border-line bg-card shadow-hairline', className)}>
      <table className="w-full border-collapse text-left text-ui">{children}</table>
    </div>
  );
}

export function TableHead({ children }: { children: ReactNode }) {
  return (
    <thead className="bg-sunken">
      <tr className="border-b border-line">{children}</tr>
    </thead>
  );
}

export function Th({ children, className, align = 'left' }: { children?: ReactNode; className?: string; align?: 'left' | 'right' }) {
  return (
    <th className={cn('h-9 whitespace-nowrap px-4 text-micro font-semibold uppercase text-ink-3', align === 'right' && 'text-right', className)}>{children}</th>
  );
}

export function Tr({ children, onClick, className }: { children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <tr
      onClick={onClick}
      className={cn('h-[46px] border-b border-line last:border-b-0', onClick && 'cursor-pointer transition-colors hover:bg-hover/60', className)}
    >
      {children}
    </tr>
  );
}

export function Td({ children, className, align = 'left' }: { children?: ReactNode; className?: string; align?: 'left' | 'right' }) {
  return <td className={cn('px-4 py-2 text-ink', align === 'right' && 'text-right tabular', className)}>{children}</td>;
}
