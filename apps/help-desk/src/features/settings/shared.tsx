import { CaretDown, Lock } from '@phosphor-icons/react';
import { forwardRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../ui/cn';
import { Input, Textarea } from '../../ui/Form';

/** The header every settings section opens with: a title, one line of why, and its action. */
export function SectionHeader({ title, description, action }: { title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start gap-x-4 gap-y-3">
      <div className="min-w-[min(100%,260px)] flex-1">
        <h2 className="font-display text-display-sm text-ink">{title}</h2>
        {description && <p className="mt-1 text-ui text-ink-2 text-pretty">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

export function ReadOnlyNote({ children = 'Only admins can change this' }: { children?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-2 rounded-md bg-sunken px-3 py-2 text-meta text-ink-2">
      <Lock size={14} className="shrink-0 text-ink-3" />
      {children}
    </div>
  );
}

/**
 * A text input that saves when it loses focus (or on Enter), and only when the
 * value actually changed. Pass `key={value}` from the parent so a refetched
 * value replaces the draft.
 */
export function BlurInput({
  value,
  onCommit,
  validate,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange'> & {
  value: string;
  onCommit: (v: string) => void;
  validate?: (v: string) => string | null;
}) {
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const commit = () => {
    const next = draft.trim();
    if (next === value) return setError(null);
    const problem = validate?.(next) ?? null;
    setError(problem);
    if (problem) return;
    onCommit(next);
  };
  return (
    <>
      <Input
        {...props}
        value={draft}
        invalid={Boolean(error)}
        onChange={e => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={e => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') {
            setDraft(value);
            setError(null);
          }
        }}
      />
      {error && <p className="text-meta text-danger">{error}</p>}
    </>
  );
}

export function BlurTextarea({
  value,
  onCommit,
  disabled,
  placeholder,
  id,
}: {
  value: string;
  onCommit: (v: string) => void;
  disabled?: boolean;
  placeholder?: string;
  id?: string;
}) {
  const [draft, setDraft] = useState(value);
  return (
    <Textarea
      id={id}
      value={draft}
      disabled={disabled}
      placeholder={placeholder}
      minRows={3}
      onChange={e => setDraft(e.target.value)}
      onBlur={() => draft.trim() !== value && onCommit(draft.trim())}
    />
  );
}

/** A property shown as a button that opens its picker, per the inline-editing pattern. */
export const PickerButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { empty?: boolean; caret?: boolean }>(
  function PickerButton({ className, children, empty, caret = true, disabled, ...props }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        disabled={disabled}
        className={cn(
          'inline-flex h-8 max-w-full items-center gap-1.5 rounded-sm px-2 text-ui transition-colors',
          empty ? 'text-ink-3' : 'text-ink',
          disabled ? 'cursor-default' : 'hover:bg-hover',
          className,
        )}
        {...props}
      >
        <span className="min-w-0 truncate">{children}</span>
        {caret && !disabled && <CaretDown size={12} className="shrink-0 text-ink-3" />}
      </button>
    );
  },
);

/** "30m", "8h", "2d", "1h 30m" or a bare number of minutes, to minutes. */
export function parseDuration(raw: string): number | null {
  const s = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!s) return null;
  if (/^\d+(\.\d+)?$/.test(s)) return Math.round(Number(s));
  const re = /(\d+(?:\.\d+)?)\s*(d|days?|h|hrs?|hours?|m|mins?|minutes?)/g;
  let total = 0;
  let consumed = '';
  for (const m of s.matchAll(re)) {
    const n = Number(m[1]);
    const unit = m[2][0];
    total += unit === 'd' ? n * 1440 : unit === 'h' ? n * 60 : n;
    consumed += m[0];
  }
  if (!consumed || consumed.replace(/\s/g, '') !== s.replace(/\s/g, '')) return null;
  return Math.round(total);
}
