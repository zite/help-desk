import type { ReactNode } from 'react';
import { isMac } from '../lib/hotkeys';
import { cn } from './cn';

const GLYPHS: Record<string, string> = {
  mod: isMac ? '⌘' : 'Ctrl',
  shift: '⇧',
  alt: isMac ? '⌥' : 'Alt',
  enter: '↵',
  esc: 'Esc',
  backspace: '⌫',
  up: '↑',
  down: '↓',
  space: 'Space',
  tab: 'Tab',
};

/** Keycaps. `keys="mod+enter"` renders ⌘ ↵; "G I" is a sequence. */
export function Kbd({ children, keys, tone = 'default', className }: { children?: ReactNode; keys?: string; tone?: 'default' | 'inverse' | 'bare'; className?: string }) {
  const parts = keys ? keys.split(/\+| /).filter(Boolean).map(k => GLYPHS[k.toLowerCase()] ?? k.toUpperCase()) : null;
  const cap = (content: ReactNode, key?: string | number) => (
    <kbd
      key={key}
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-xs px-1 font-sans text-[11.5px] font-medium leading-none',
        tone === 'default' && 'bg-card text-ink-2 shadow-key ring-1 ring-line-strong',
        tone === 'inverse' && 'bg-white/20 text-current',
        tone === 'bare' && 'text-ink-3',
        className,
      )}
    >
      {content}
    </kbd>
  );
  if (!parts) return cap(children);
  return <span className="inline-flex items-center gap-0.5">{parts.map((p, i) => cap(p, i))}</span>;
}
