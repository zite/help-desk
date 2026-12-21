import type { ReactNode } from 'react';
import { cn } from './cn';

export type TabItem = { value: string; label: ReactNode; count?: number | null; icon?: ReactNode };

/** Underline tabs: swap the content below, never the header above. */
export function Tabs({ items, value, onChange, className, end }: { items: TabItem[]; value: string; onChange: (v: string) => void; className?: string; end?: ReactNode }) {
  return (
    <div className={cn('flex items-center gap-6 overflow-x-auto no-scrollbar', className)} role="tablist">
      {items.map(item => {
        const active = value === item.value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'relative inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap px-0.5 text-ui font-medium transition-colors',
              'after:absolute after:inset-x-0 after:-bottom-px after:h-[2px] after:rounded-full after:transition-colors',
              active ? 'text-ink after:bg-accent' : 'text-ink-2 after:bg-transparent hover:text-ink',
            )}
          >
            {item.icon}
            {item.label}
            {item.count != null && item.count > 0 && (
              <span className={cn('tabular rounded-full px-1.5 text-[11.5px] font-semibold', active ? 'bg-selected text-accent' : 'bg-sunken text-ink-2')}>
                {item.count}
              </span>
            )}
          </button>
        );
      })}
      {end && <div className="ml-auto hidden items-center gap-1.5 pl-4 sm:flex">{end}</div>}
    </div>
  );
}
