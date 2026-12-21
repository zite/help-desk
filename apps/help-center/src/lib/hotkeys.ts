import { useEffect, useRef } from 'react';

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** Typing in a field, or a menu/dialog owning the keyboard, must never trigger a shortcut. */
function shouldIgnore(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null;
  if (!t) return false;
  if (t.isContentEditable) return true;
  const tag = t.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (t.closest('[role="menu"], [role="listbox"], [cmdk-root]')) return true;
  return false;
}

/** Enter and Space already mean "press this" on a focused control. */
const CONTROL = 'button, a[href], [role="button"], [role="tab"], [role="radio"], [role="checkbox"], [role="switch"]';
function isControlKey(e: KeyboardEvent) {
  if (e.key !== 'Enter' && e.key !== ' ') return false;
  const t = e.target as HTMLElement | null;
  return Boolean(t?.closest?.(CONTROL));
}

export function hasOpenOverlay() {
  return Boolean(
    document.querySelector('[role="dialog"][data-state="open"], [role="menu"][data-state="open"], [data-radix-popper-content-wrapper] [role="listbox"]'),
  );
}

function matches(e: KeyboardEvent, combo: string) {
  const parts = combo.toLowerCase().split('+');
  const key = parts.pop()!;
  const needMod = parts.includes('mod');
  const needShift = parts.includes('shift');
  const needAlt = parts.includes('alt');
  if (needMod !== (e.metaKey || e.ctrlKey)) return false;
  if (needAlt !== e.altKey) return false;
  const k = e.key.toLowerCase();
  if (key.length === 1 && !/[a-z0-9]/.test(key)) return k === key;
  if (needShift !== e.shiftKey) return false;
  if (key === 'esc' || key === 'escape') return k === 'escape';
  if (key === 'enter') return k === 'enter';
  if (key === 'up') return k === 'arrowup';
  if (key === 'down') return k === 'arrowdown';
  return k === key;
}

export type HotkeyMap = Record<string, (e: KeyboardEvent) => void>;

/**
 * Bindings like `{ 'mod+k': fn, j: fn }`. Handlers always see the latest closure
 * (kept in a ref), so callers needn't memoise. Two-key sequences ("g i") are
 * supported: the first key arms the sequence for a second.
 */
export function useHotkeys(map: HotkeyMap, opts: { enabled?: boolean; allowInInputs?: string[] } = {}) {
  const ref = useRef(map);
  ref.current = map;
  const { enabled = true, allowInInputs = [] } = opts;
  const pending = useRef<{ key: string; at: number } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      const now = Date.now();
      const prefix = pending.current && now - pending.current.at < 1200 ? pending.current.key : null;
      for (const [combo, handler] of Object.entries(ref.current)) {
        const seq = combo.split(' ');
        if (seq.length === 2) {
          if (prefix !== seq[0] || !matches(e, seq[1])) continue;
        } else if (!matches(e, combo)) continue;
        if (shouldIgnore(e) && !allowInInputs.includes(combo)) continue;
        if (isControlKey(e) && !combo.includes('mod')) continue;
        if (hasOpenOverlay() && !allowInInputs.includes(combo)) continue;
        e.preventDefault();
        pending.current = null;
        handler(e);
        return;
      }
      const starts = Object.keys(ref.current).some(c => c.includes(' ') && c.split(' ')[0] === e.key.toLowerCase());
      if (starts && !shouldIgnore(e) && !e.metaKey && !e.ctrlKey) pending.current = { key: e.key.toLowerCase(), at: now };
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, allowInInputs.join(',')]);
}
