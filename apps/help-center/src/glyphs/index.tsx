import { cn } from '../ui/cn';

export function Logo({ size = 26, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={cn('shrink-0', className)} aria-hidden>
      <rect width="32" height="32" rx="8" fill="rgb(var(--accent))" />
      <path d="M9 11.5A3.5 3.5 0 0 1 12.5 8h7A3.5 3.5 0 0 1 23 11.5v5a3.5 3.5 0 0 1-3.5 3.5H15l-4.2 3.4c-.5.4-1.3 0-1.3-.6V20.4A3.5 3.5 0 0 1 9 16.5v-5Z" fill="rgb(var(--on-accent))" />
      <path d="M13 14.2h6" stroke="rgb(var(--accent))" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
