import { Archive, CheckCircle, Clock, Hourglass, Stack, Timer, Tray, UserCircleDashed, UsersThree, Funnel } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { inboxLink } from '../../lib/links';
import { useWorkspace } from '../../lib/workspace';
import { cn } from '../../ui/cn';

export const BUILT_IN_QUEUES: { id: string; label: string; icon: ReactNode; counted: boolean; empty: string }[] = [
  { id: 'mine', label: 'Your inbox', icon: <Tray size={18} />, counted: true, empty: 'Nothing assigned to you needs attention.' },
  { id: 'unassigned', label: 'Unassigned', icon: <UserCircleDashed size={18} />, counted: true, empty: 'Every new ticket has an owner.' },
  { id: 'open', label: 'All open', icon: <Stack size={18} />, counted: true, empty: 'No open tickets across the team.' },
  { id: 'risk', label: 'At risk', icon: <Timer size={18} />, counted: true, empty: 'No SLAs are close to breaching.' },
  { id: 'pending', label: 'Pending', icon: <Hourglass size={18} />, counted: true, empty: 'Nobody is waiting on a customer.' },
  { id: 'snoozed', label: 'Snoozed', icon: <Clock size={18} />, counted: true, empty: 'Snoozed tickets come back here until they wake.' },
  { id: 'solved', label: 'Solved', icon: <CheckCircle size={18} />, counted: false, empty: 'Solved tickets will show up here.' },
  { id: 'all', label: 'All tickets', icon: <Archive size={18} />, counted: false, empty: 'No tickets yet.' },
];

export function useQueueMeta(queue: string) {
  const ws = useWorkspace();
  const built = BUILT_IN_QUEUES.find(q => q.id === queue);
  if (built) return { label: built.label, empty: built.empty, kind: 'Queue' as const };
  if (queue.startsWith('team-')) {
    const team = ws.teamById.get(queue.slice(5));
    return { label: team?.name ?? 'Team', empty: `No open tickets for ${team?.name ?? 'this team'}.`, kind: 'Team' as const };
  }
  if (queue.startsWith('view-')) {
    const view = ws.viewById.get(queue.slice(5));
    return { label: view?.name ?? 'View', empty: 'No tickets match this view.', kind: 'View' as const };
  }
  return { label: 'Tickets', empty: 'No tickets.', kind: 'Queue' as const };
}

function RailLink({ queue, icon, label, count, danger }: { queue: string; icon: ReactNode; label: string; count?: number; danger?: boolean }) {
  return (
    <Link
      {...inboxLink(queue)}
      className="flex h-9 items-center gap-2.5 rounded-md px-2.5 text-ui transition-colors"
      activeProps={{ className: 'bg-selected font-medium text-accent' }}
      inactiveProps={{ className: 'text-ink-2 hover:bg-hover hover:text-ink' }}
    >
      <span className="flex w-[18px] justify-center">{icon}</span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count != null && count > 0 && (
        <span className={cn('tabular text-meta', danger ? 'font-semibold text-danger' : 'text-ink-3')}>{count}</span>
      )}
    </Link>
  );
}

export function QueueRail() {
  const ws = useWorkspace();
  return (
    <nav aria-label="Queues" className="flex h-full flex-col gap-5 overflow-y-auto px-3 py-4">
      <div className="flex flex-col gap-0.5">
        {BUILT_IN_QUEUES.map(q => (
          <RailLink key={q.id} queue={q.id} icon={q.icon} label={q.label} count={q.counted ? ws.counts[q.id] : undefined} danger={q.id === 'risk'} />
        ))}
      </div>
      {ws.views.length > 0 && (
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center justify-between px-2.5 pb-1 text-micro font-semibold uppercase text-ink-3">
            Views
            <Link to="/settings/$section" params={{ section: 'views' }} className="normal-case tracking-normal text-ink-3 hover:text-ink" aria-label="Manage views">
              Edit
            </Link>
          </div>
          {ws.views.map(v => (
            <RailLink key={v.id} queue={`view-${v.id}`} icon={<Funnel size={17} />} label={v.name} />
          ))}
        </div>
      )}
      {ws.teams.length > 0 && (
        <div className="flex flex-col gap-0.5">
          <div className="px-2.5 pb-1 text-micro font-semibold uppercase text-ink-3">Teams</div>
          {ws.teams.map(t => (
            <RailLink key={t.id} queue={`team-${t.id}`} icon={<UsersThree size={17} />} label={t.name} count={ws.counts[`team-${t.id}`]} />
          ))}
        </div>
      )}
    </nav>
  );
}
