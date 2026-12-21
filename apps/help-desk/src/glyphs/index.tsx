import { CaretDoubleUp, CaretDown, ChatCircle, EnvelopeSimple, Equals, Lifebuoy, Phone, Timer, WarningDiamond } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { duration } from '../lib/format';
import { slaFor } from '../lib/sla';
import type { TicketRow } from '../lib/types';
import { cn } from '../ui/cn';

/** Ticket numbers read like an invoice: #1042. */
export function ticketRef(n: number) {
  return `#${1000 + n}`;
}

const STATUS_TONE: Record<string, string> = {
  New: 'text-info',
  Open: 'text-ink-2',
  Pending: 'text-warning',
  'On hold': 'text-ink-3',
  Solved: 'text-success',
  Closed: 'text-ink-3',
};

/** One ring, filled in steps as a ticket moves toward done. Shape, not just colour, tells them apart. */
export function StatusGlyph({ status, size = 16, className }: { status: string; size?: number; className?: string }) {
  const tone = STATUS_TONE[status] ?? 'text-ink-3';
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className={cn('shrink-0', tone, className)} aria-hidden>
      {status === 'New' && (
        <>
          <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.6 1.9" />
          <circle cx="8" cy="8" r="2.4" fill="currentColor" />
        </>
      )}
      {status === 'Open' && <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.6" />}
      {status === 'Pending' && (
        <>
          <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M8 4.2V8l2.6 1.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {status === 'On hold' && (
        <>
          <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M6.4 5.6v4.8M9.6 5.6v4.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {(status === 'Solved' || status === 'Closed') && (
        <>
          <circle cx="8" cy="8" r="7" fill="currentColor" />
          <path d="M5 8.2l2 2 4-4.2" fill="none" stroke="rgb(var(--card))" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

export function StatusLabel({ status, className }: { status: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-ui text-ink', className)}>
      <StatusGlyph status={status} />
      {status}
    </span>
  );
}

export function PriorityGlyph({ priority, size = 16, className }: { priority: string; size?: number; className?: string }) {
  const props = { size, className: cn('shrink-0', className) };
  if (priority === 'Urgent') return <WarningDiamond weight="fill" {...props} className={cn(props.className, 'text-danger')} />;
  if (priority === 'High') return <CaretDoubleUp weight="bold" {...props} className={cn(props.className, 'text-warning')} />;
  if (priority === 'Low') return <CaretDown weight="bold" {...props} className={cn(props.className, 'text-ink-3')} />;
  return <Equals weight="bold" {...props} className={cn(props.className, 'text-ink-3')} />;
}

export function PriorityLabel({ priority, className }: { priority: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-ui text-ink', className)}>
      <PriorityGlyph priority={priority} />
      {priority}
    </span>
  );
}

export function ChannelIcon({ channel, size = 16, className }: { channel: string; size?: number; className?: string }) {
  const props = { size, className: cn('shrink-0 text-ink-3', className) };
  if (channel === 'Help center') return <Lifebuoy {...props} />;
  if (channel === 'Chat') return <ChatCircle {...props} />;
  if (channel === 'Phone') return <Phone {...props} />;
  return <EnvelopeSimple {...props} />;
}

/**
 * The SLA chip only shows when it matters (at risk or breached) unless
 * `always` is set, e.g. in the ticket's properties panel.
 */
export function SlaChip({ ticket, always, className }: { ticket: Pick<TicketRow, 'status' | 'firstResponseAt' | 'firstResponseDueAt' | 'resolutionDueAt'>; always?: boolean; className?: string }) {
  const sla = slaFor(ticket);
  if (!sla || (sla.state === 'ok' && !always)) return null;
  const tone = sla.state === 'breached' ? 'bg-danger/10 text-danger ring-danger/20' : sla.state === 'risk' ? 'bg-warning/10 text-warning ring-warning/25' : 'bg-sunken text-ink-2 ring-line';
  const time = duration(Math.abs(sla.minutes));
  const label: ReactNode = sla.state === 'breached' ? `${sla.target} overdue ${time}` : `${sla.target} in ${time}`;
  return (
    <span
      title={`${sla.target} due ${new Date(sla.due).toLocaleString()}`}
      className={cn('tabular inline-flex h-[22px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 text-meta font-medium ring-1 ring-inset', tone, className)}
    >
      <Timer size={13} weight="bold" />
      {label}
    </span>
  );
}

export function Logo({ size = 26, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={cn('shrink-0', className)} aria-hidden>
      <rect width="32" height="32" rx="8" fill="rgb(var(--accent))" />
      <path d="M9 11.5A3.5 3.5 0 0 1 12.5 8h7A3.5 3.5 0 0 1 23 11.5v5a3.5 3.5 0 0 1-3.5 3.5H15l-4.2 3.4c-.5.4-1.3 0-1.3-.6V20.4A3.5 3.5 0 0 1 9 16.5v-5Z" fill="rgb(var(--on-accent))" />
      <path d="M13 14.2h6" stroke="rgb(var(--accent))" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
