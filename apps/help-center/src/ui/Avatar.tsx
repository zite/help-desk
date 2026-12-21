import type { CSSProperties } from 'react';
import { initials } from '../lib/format';
import { cn } from './cn';

/** A muted palette people can't choose; picked by a stable hash of the name. */
const TINTS = ['#2f7d73', '#b5662a', '#5a6fb3', '#a24f6f', '#6d8a2f', '#8a6a3c', '#3f7fa6', '#9a5aa0', '#c08a1f', '#4f8a5c'];

function tintFor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
  return TINTS[Math.abs(h) % TINTS.length];
}

export function Avatar({ name, size = 28, className, ring }: { name: string | null | undefined; size?: number; className?: string; ring?: boolean }) {
  if (!name) return <Unassigned size={size} className={className} />;
  const style: CSSProperties = {
    width: size,
    height: size,
    fontSize: Math.max(9, Math.round(size * (size >= 32 ? 0.36 : 0.4))),
    ['--c' as string]: tintFor(name),
  };
  return (
    <span
      title={name}
      style={style}
      className={cn(
        'relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full font-semibold leading-none',
        'bg-[color:color-mix(in_oklab,var(--c)_20%,rgb(var(--card)))] text-[color:color-mix(in_oklab,var(--c)_70%,rgb(var(--ink)))]',
        'dark:bg-[color:color-mix(in_oklab,var(--c)_40%,rgb(var(--card)))] dark:text-[color:color-mix(in_oklab,var(--c)_20%,rgb(var(--ink)))]',
        ring && 'ring-2 ring-card',
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

export function Unassigned({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <span
      title="Unassigned"
      style={{ width: size, height: size }}
      className={cn('inline-flex shrink-0 rounded-full border border-dashed border-control bg-transparent', className)}
    />
  );
}

export function AvatarStack({ names, size = 24, max = 4, className }: { names: string[]; size?: number; max?: number; className?: string }) {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  const overlap = { marginLeft: -Math.max(4, Math.round(size * 0.2)) };
  return (
    <span className={cn('inline-flex items-center', className)}>
      {shown.map((n, i) => (
        <span key={`${n}-${i}`} style={i > 0 ? overlap : undefined} className="inline-flex rounded-full">
          <Avatar name={n} size={size} className="ring-2 ring-card" />
        </span>
      ))}
      {rest > 0 && (
        <span
          style={{ width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.38)), ...overlap }}
          className="inline-flex shrink-0 items-center justify-center rounded-full bg-sunken font-semibold text-ink-2 ring-2 ring-card"
        >
          +{rest}
        </span>
      )}
    </span>
  );
}
