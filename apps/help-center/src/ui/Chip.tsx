import type { CSSProperties, ReactNode } from 'react';
import { cn } from './cn';

export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'accent' | 'note';

const TONES: Record<Tone, string> = {
  neutral: 'bg-sunken text-ink-2 ring-line',
  success: 'bg-success/10 text-success ring-success/20',
  warning: 'bg-warning/10 text-warning ring-warning/25',
  danger: 'bg-danger/10 text-danger ring-danger/20',
  info: 'bg-info/10 text-info ring-info/20',
  accent: 'bg-selected text-accent ring-accent/20',
  note: 'bg-note text-note-ink ring-note-line',
};

/** A small status word: "Breached", "Enterprise", "Draft". */
export function Badge({ tone = 'neutral', children, icon, className, dot }: { tone?: Tone; children: ReactNode; icon?: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cn('inline-flex h-[22px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 text-meta font-medium ring-1 ring-inset', TONES[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {icon}
      {children}
    </span>
  );
}

export function Count({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'accent' | 'danger'; className?: string }) {
  return (
    <span
      className={cn(
        'tabular inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11.5px] font-semibold',
        tone === 'neutral' && 'bg-sunken text-ink-2',
        tone === 'accent' && 'bg-accent text-on-accent',
        tone === 'danger' && 'bg-danger text-white dark:text-paper',
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * A tag: a soft wash of its colour with the name mixed toward ink, so any
 * catalogue colour stays readable in both themes.
 */
export function TagChip({ name, color, className, onRemove }: { name: string; color?: string | null; className?: string; onRemove?: () => void }) {
  return (
    <span
      style={{ ['--c' as string]: color || '#8a857a' } as CSSProperties}
      className={cn(
        'inline-flex h-[22px] max-w-[170px] shrink-0 items-center gap-1 rounded-sm px-1.5 text-meta font-medium',
        'bg-[color:color-mix(in_oklab,var(--c)_14%,transparent)] text-[color:color-mix(in_oklab,var(--c)_55%,rgb(var(--ink)))]',
        className,
      )}
    >
      <span className="truncate">{name}</span>
      {onRemove && (
        <button type="button" aria-label={`Remove ${name}`} onClick={onRemove} className="-mr-0.5 text-current hover:text-ink">
          ×
        </button>
      )}
    </span>
  );
}

export function Swatch({ color, size = 10, className }: { color: string; size?: number; className?: string }) {
  return <span className={cn('inline-block shrink-0 rounded-full', className)} style={{ width: size, height: size, background: color }} />;
}
