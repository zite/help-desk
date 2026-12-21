import { Buildings, CaretDown, ThumbsDown, ThumbsUp, Tray } from '@phosphor-icons/react';
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { inboxLink } from '../../lib/links';
import { StatusGlyph, ticketRef } from '../../glyphs';
import { TIERS, type Tier } from '../../lib/constants';
import { percent, plural, timeAgo } from '../../lib/format';
import type { TicketRow } from '../../lib/types';
import { Badge, type Tone } from '../../ui/Chip';
import { cn } from '../../ui/cn';
import { Segmented, Textarea } from '../../ui/Form';
import { Card, EmptyState, Skeleton } from '../../ui/Layout';
import { OptionPicker, type Option } from '../../ui/OptionPicker';
import { useOrganizations } from './queries';


const TIER_TONE: Record<string, Tone> = { Enterprise: 'accent', Business: 'info', Standard: 'neutral' };

export function TierBadge({ tier, className }: { tier: string | null | undefined; className?: string }) {
  if (!tier) return null;
  return (
    <Badge tone={TIER_TONE[tier] ?? 'neutral'} className={className}>
      {tier}
    </Badge>
  );
}

/** Customers and Organizations are two halves of one directory. */
export function DirectorySwitch({ current }: { current: 'customers' | 'organizations' }) {
  const navigate = useNavigate();
  return (
    <Segmented
      value={current}
      onChange={v => navigate({ to: v === 'customers' ? '/customers' : '/organizations' })}
      options={[
        { value: 'customers', label: 'People' },
        { value: 'organizations', label: 'Organizations' },
      ]}
    />
  );
}

const inlineBase =
  'w-full min-w-0 rounded-sm border border-transparent bg-transparent px-2 text-ui text-ink transition-[border-color,background-color,box-shadow] placeholder:text-ink-3 hover:bg-hover focus:border-accent focus:bg-card focus:outline-none focus:ring-[3px] focus:ring-accent/20';

/** A fact that edits in place: saves on blur or Enter, Esc puts it back. */
export function InlineText({
  value,
  onSave,
  placeholder,
  label,
  type = 'text',
  required,
  className,
}: {
  value: string;
  onSave: (v: string) => void;
  placeholder: string;
  label: string;
  type?: 'text' | 'email' | 'tel';
  required?: boolean;
  className?: string;
}) {
  const [draft, setDraft] = useState(value);
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setDraft(value);
  }, [value]);

  const commit = () => {
    const next = draft.trim();
    if (required && !next) {
      setDraft(value);
      return;
    }
    if (next !== value) onSave(next);
    setDraft(next);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') e.currentTarget.blur();
    if (e.key === 'Escape') {
      setDraft(value);
      requestAnimationFrame(() => (e.target as HTMLInputElement).blur());
    }
  };

  return (
    <input
      aria-label={label}
      type={type}
      value={draft}
      placeholder={placeholder}
      onChange={e => setDraft(e.target.value)}
      onFocus={() => (focused.current = true)}
      onBlur={() => {
        focused.current = false;
        commit();
      }}
      onKeyDown={onKeyDown}
      className={cn(inlineBase, 'h-8', className)}
    />
  );
}

export function InlineNotes({ value, onSave, placeholder = 'Add notes for the team' }: { value: string; onSave: (v: string) => void; placeholder?: string }) {
  const [draft, setDraft] = useState(value);
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setDraft(value);
  }, [value]);
  return (
    <Textarea
      aria-label="Notes"
      value={draft}
      minRows={3}
      placeholder={placeholder}
      onChange={e => setDraft(e.target.value)}
      onFocus={() => (focused.current = true)}
      onBlur={() => {
        focused.current = false;
        if (draft !== value) onSave(draft);
      }}
      className="text-ui"
    />
  );
}

const pickerTrigger = 'flex h-8 w-full min-w-0 items-center gap-2 rounded-sm px-2 text-left text-ui hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent';

export function OrganizationPicker({
  value,
  onChange,
  variant = 'inline',
}: {
  value: string | null;
  onChange: (id: string | null) => void;
  variant?: 'inline' | 'field';
}) {
  const { data } = useOrganizations();
  const orgs = (data?.organizations ?? []).filter(o => !o.id.startsWith('tmp-'));
  const current = orgs.find(o => o.id === value);
  const options: Option<string>[] = [
    { value: '', label: 'No organization', icon: <Buildings size={16} className="text-ink-3" /> },
    ...orgs.map(o => ({ value: o.id, label: o.name, hint: o.tier, keywords: [o.domain] })),
  ];
  return (
    <OptionPicker
      value={value ?? ''}
      onChange={v => onChange(v || null)}
      options={options}
      placeholder="Find an organization…"
      trigger={
        <button
          type="button"
          className={cn(
            pickerTrigger,
            variant === 'field' && 'h-9 rounded-md border border-control bg-card px-3 hover:border-ink-3 hover:bg-card',
          )}
        >
          <span className={cn('min-w-0 flex-1 truncate', current ? 'text-ink' : 'text-ink-3')}>{current?.name ?? 'Add organization'}</span>
          {variant === 'field' && <CaretDown size={13} className="shrink-0 text-ink-3" />}
        </button>
      }
    />
  );
}

const TIER_OPTIONS: Option<Tier>[] = TIERS.map((t, i) => ({ value: t, label: t, shortcut: String(i + 1) }));

const TierOptionPicker = OptionPicker<Tier>;

export function TierPicker({ value, onChange }: { value: string; onChange: (tier: Tier) => void }) {
  return (
    <TierOptionPicker
      value={TIER_OPTIONS.find(o => o.value === value)?.value ?? null}
      onChange={onChange}
      options={TIER_OPTIONS}
      placeholder="Tier…"
      width={220}
      trigger={
        <button type="button" className={pickerTrigger}>
          <TierBadge tier={value} />
        </button>
      }
    />
  );
}

/** The conversations a person or organization has had, newest first. */
export function TicketList({
  tickets,
  loading,
  showCustomer,
  emptyAction,
}: {
  tickets: TicketRow[] | undefined;
  loading: boolean;
  showCustomer?: boolean;
  emptyAction?: ReactNode;
}) {
  if (loading) {
    return (
      <Card>
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex h-[46px] items-center gap-3 border-b border-line px-4 last:border-b-0">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-3.5 w-12" />
            <Skeleton className="h-3.5" style={{ width: `${30 + ((i * 17) % 35)}%` }} />
          </div>
        ))}
      </Card>
    );
  }
  if (!tickets?.length) {
    return (
      <Card>
        <EmptyState
          compact
          icon={<Tray size={22} weight="duotone" />}
          title="No tickets yet"
          description="Conversations show up here as soon as one is opened."
          action={emptyAction}
        />
      </Card>
    );
  }
  return (
    <Card className="overflow-hidden">
      <ul>
        {tickets.map(t => (
          <li key={t.id} className="border-b border-line last:border-b-0">
            <Link
              {...inboxLink('all', t.id)}
              className="flex min-h-[46px] items-center gap-3 px-4 py-2 text-ui transition-colors hover:bg-hover/60 focus-visible:bg-hover focus-visible:outline-none"
            >
              <span className="flex w-[92px] shrink-0 items-center gap-1.5 text-ink-2">
                <StatusGlyph status={t.status} />
                <span className="truncate">{t.status}</span>
              </span>
              <span className="hidden w-12 shrink-0 font-mono text-[12.5px] text-ink-3 sm:inline">{ticketRef(t.number)}</span>
              <span className="min-w-0 flex-1 truncate text-ink">{t.subject}</span>
              {showCustomer && <span className="hidden max-w-[160px] shrink-0 truncate text-ink-3 md:inline">{t.customerName}</span>}
              <span className="tabular w-[72px] shrink-0 text-right text-meta text-ink-3">{timeAgo(t.lastMessageAt ?? t.createdAt)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function CsatSummary({ good, bad }: { good: number; bad: number }) {
  const total = good + bad;
  if (!total) return null;
  return (
    <Card padded>
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <div>
          <div className="text-micro font-semibold uppercase text-ink-3">CSAT</div>
          <div className="mt-1 font-display text-display-lg tabular text-ink">{percent(good, total)}</div>
          <div className="text-meta text-ink-2">{plural(total, 'rating')}</div>
        </div>
        <div className="flex gap-6 pb-1 text-ui">
          <span className="inline-flex items-center gap-1.5 text-ink">
            <ThumbsUp size={16} className="text-success" />
            <span className="tabular">{good}</span> Good
          </span>
          <span className="inline-flex items-center gap-1.5 text-ink">
            <ThumbsDown size={16} className="text-danger" />
            <span className="tabular">{bad}</span> Bad
          </span>
        </div>
      </div>
    </Card>
  );
}

/** A skeleton shaped like a directory table, for first load. */
export function TableSkeleton({ columns, rows = 8 }: { columns: number; rows?: number }) {
  return (
    <Card className="overflow-hidden">
      <div className="h-9 border-b border-line bg-sunken" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex h-[46px] items-center gap-6 border-b border-line px-4 last:border-b-0">
          <div className="flex w-[30%] items-center gap-2.5">
            <Skeleton className="h-7 w-7 shrink-0 rounded-full" />
            <Skeleton className="h-3.5" style={{ width: `${50 + ((i * 29) % 40)}%` }} />
          </div>
          {Array.from({ length: columns - 1 }, (_, j) => (
            <Skeleton key={j} className="hidden h-3.5 flex-1 md:block" style={{ maxWidth: `${40 + ((i + j) * 13) % 50}px` }} />
          ))}
        </div>
      ))}
    </Card>
  );
}
