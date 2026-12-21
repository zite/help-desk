import { ArrowLeft, ArrowSquareOut, CheckCircle, Clock, DotsThree, Link as LinkIcon, SidebarSimple, UserCircleCheck } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import type { ListTicketsOutputType } from '../../functions/listTickets.functions';
import { ChannelIcon, PriorityGlyph, SlaChip, StatusGlyph, ticketRef } from '../../glyphs';
import { shortDate } from '../../lib/format';
import { useHotkeys } from '../../lib/hotkeys';
import { applyPatch, useReply, useTicketActions } from '../../lib/mutations';
import { qk, useTicket } from '../../lib/queries';
import type { TicketPatch, TicketRow } from '../../lib/types';
import { useWorkspace } from '../../lib/workspace';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { TagChip } from '../../ui/Chip';
import { cn } from '../../ui/cn';
import { Skeleton } from '../../ui/Layout';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '../../ui/Menu';
import { Tooltip } from '../../ui/Tooltip';
import { Composer, type ComposerHandle } from './Composer';
import { AssigneePicker, PriorityPicker, SnoozePicker, StatusPicker, TagPicker, TeamPicker } from './pickers';
import { Timeline } from './Timeline';

type PickerKey = 'status' | 'priority' | 'assignee' | 'team' | 'tags' | 'snooze' | null;

const prop = 'inline-flex h-8 max-w-full items-center gap-1.5 rounded-md px-2 text-ui text-ink transition-colors hover:bg-hover data-[state=open]:bg-hover';

/** A row from any loaded list, so the header paints before the detail arrives. */
function useCachedRow(id: string): TicketRow | undefined {
  const qc = useQueryClient();
  for (const [, data] of qc.getQueriesData<ListTicketsOutputType>({ queryKey: qk.ticketsAll })) {
    const hit = data?.tickets.find(t => t.id === id);
    if (hit) return hit;
  }
  return undefined;
}

export function TicketView({
  ticketId,
  onPatched,
  onBack,
  panelOpen,
  onTogglePanel,
  hotkeysEnabled = true,
}: {
  ticketId: string;
  /** Called with the ticket as it will look after a change, so a queue can move on when it leaves. */
  onPatched?: (next: TicketRow) => void;
  onBack?: () => void;
  panelOpen?: boolean;
  onTogglePanel?: () => void;
  hotkeysEnabled?: boolean;
}) {
  const ws = useWorkspace();
  const detail = useTicket(ticketId);
  const cached = useCachedRow(ticketId);
  const ticket = detail.data?.ticket ?? cached;
  const actions = useTicketActions(ws.me.id);
  const reply = useReply(ws.me);
  const composer = useRef<ComposerHandle>(null);
  const [picker, setPicker] = useState<PickerKey>(null);
  const [editingSubject, setEditingSubject] = useState(false);

  const patch = (p: TicketPatch) => {
    if (!ticket) return;
    actions.patch(ticket.id, p);
    onPatched?.(applyPatch(ticket, p, ws.me.id));
  };

  const solve = () => {
    if (!ticket || ticket.status === 'Solved' || ticket.status === 'Closed') return;
    patch({ status: 'Solved' });
    toast(`${ticketRef(ticket.number)} solved`, { action: { label: 'Undo', onClick: () => actions.patch(ticket.id, { status: ticket.status as TicketPatch['status'] }) } });
  };

  useHotkeys(
    {
      r: () => composer.current?.focus('Reply'),
      n: () => composer.current?.focus('Note'),
      m: () => composer.current?.openMacros(),
      e: solve,
      s: () => setPicker('status'),
      p: () => setPicker('priority'),
      a: () => setPicker('assignee'),
      l: () => setPicker('tags'),
      h: () => setPicker('snooze'),
      i: () => ticket && ticket.assigneeId !== ws.me.id && patch({ assigneeId: ws.me.id }),
      ']': () => onTogglePanel?.(),
    },
    { enabled: hotkeysEnabled && Boolean(ticket) },
  );

  if (!ticket) {
    return detail.isError ? (
      <div className="grid h-full place-items-center p-8 text-center">
        <div>
          <p className="font-display text-display-sm">This ticket isn’t available</p>
          <p className="mt-1 text-body text-ink-2">It may have been deleted, or the link is wrong.</p>
        </div>
      </div>
    ) : (
      <TicketSkeleton />
    );
  }

  const assignee = ticket.assigneeId ? ws.agentById.get(ticket.assigneeId) : null;
  const team = ticket.teamId ? ws.teamById.get(ticket.teamId) : null;
  const closed = ticket.status === 'Closed';
  const snoozed = ticket.snoozedUntil && new Date(ticket.snoozedUntil).getTime() > Date.now();
  const open = (k: PickerKey) => ({ open: picker === k, onOpenChange: (v: boolean) => setPicker(v ? k : null) });

  return (
    <div className="flex h-full min-h-0 flex-col bg-card">
      <header className="shrink-0 border-b border-line px-5 pb-3 pt-4 sm:px-8">
        <div className="flex items-start gap-3">
          {onBack && (
            <Button variant="ghost" size="sm" icon aria-label="Back to list" onClick={onBack} className="-ml-2 md:hidden">
              <ArrowLeft size={18} />
            </Button>
          )}
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center gap-2 text-meta text-ink-3">
              <span className="font-mono text-[12.5px]">{ticketRef(ticket.number)}</span>
              <span>·</span>
              <ChannelIcon channel={ticket.channel} size={14} />
              <span>{ticket.channel}</span>
              <span>·</span>
              <span>Opened {shortDate(ticket.createdAt)}</span>
            </div>
            {editingSubject ? (
              <input
                autoFocus
                defaultValue={ticket.subject}
                className="w-full rounded-sm bg-transparent text-[21px] font-semibold leading-7 tracking-[-0.01em] text-ink outline-none ring-2 ring-accent/30"
                onBlur={e => {
                  const v = e.target.value.trim();
                  if (v && v !== ticket.subject) patch({ subject: v });
                  setEditingSubject(false);
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                  if (e.key === 'Escape') setEditingSubject(false);
                }}
              />
            ) : (
              <h1 onClick={() => setEditingSubject(true)} className="cursor-text text-[21px] font-semibold leading-7 tracking-[-0.01em] text-ink text-balance" title="Click to rename">
                {ticket.subject}
              </h1>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {ticket.assigneeId !== ws.me.id && !closed && (
              <Tooltip content="Assign to me" shortcut="I">
                <Button variant="secondary" size="sm" leading={<UserCircleCheck size={16} />} onClick={() => patch({ assigneeId: ws.me.id })} className="hidden lg:inline-flex">
                  Take it
                </Button>
              </Tooltip>
            )}
            {ticket.status !== 'Solved' && !closed && (
              <Tooltip content="Solve" shortcut="E">
                <Button variant="secondary" size="sm" leading={<CheckCircle size={16} weight="bold" className="text-success" />} onClick={solve}>
                  Solve
                </Button>
              </Tooltip>
            )}
            <Menu>
              <MenuTrigger asChild>
                <Button variant="ghost" size="sm" icon aria-label="More actions">
                  <DotsThree size={20} weight="bold" />
                </Button>
              </MenuTrigger>
              <MenuContent align="end">
                <MenuItem icon={<ArrowSquareOut size={16} />} asChild>
                  <Link to="/tickets/$ticketId" params={{ ticketId: ticket.id }}>Open full page</Link>
                </MenuItem>
                <MenuItem
                  icon={<LinkIcon size={16} />}
                  onSelect={() => {
                    navigator.clipboard?.writeText(`${window.location.origin}/tickets/${ticket.id}`);
                    toast('Link copied');
                  }}
                >
                  Copy link
                </MenuItem>
                {ticket.status === 'Solved' && (
                  <MenuItem icon={<StatusGlyph status="Closed" />} onSelect={() => patch({ status: 'Closed' })}>
                    Close and lock
                  </MenuItem>
                )}
              </MenuContent>
            </Menu>
            {onTogglePanel && (
              <Tooltip content={panelOpen ? 'Hide customer' : 'Show customer'} shortcut="]">
                <Button variant="ghost" size="sm" icon aria-label="Toggle customer panel" onClick={onTogglePanel} className={cn('hidden xl:inline-flex', panelOpen && 'text-ink')}>
                  <SidebarSimple size={18} mirrored />
                </Button>
              </Tooltip>
            )}
          </div>
        </div>

        <div className="-ml-2 mt-2 flex flex-wrap items-center gap-x-0.5 gap-y-1">
          <StatusPicker
            {...open('status')}
            value={ticket.status}
            onChange={s => patch({ status: s })}
            trigger={
              <button type="button" className={prop} disabled={closed}>
                <StatusGlyph status={ticket.status} /> {ticket.status}
              </button>
            }
          />
          <PriorityPicker
            {...open('priority')}
            value={ticket.priority}
            onChange={p => patch({ priority: p })}
            trigger={
              <button type="button" className={prop}>
                <PriorityGlyph priority={ticket.priority} /> {ticket.priority}
              </button>
            }
          />
          <AssigneePicker
            {...open('assignee')}
            value={ticket.assigneeId}
            onChange={id => patch({ assigneeId: id })}
            trigger={
              <button type="button" className={prop}>
                <Avatar name={assignee?.name} size={22} />
                <span className={cn('truncate', !assignee && 'text-ink-3')}>{assignee ? (assignee.id === ws.me.id ? 'You' : assignee.name) : 'Unassigned'}</span>
              </button>
            }
          />
          <TeamPicker
            {...open('team')}
            value={ticket.teamId}
            onChange={id => patch({ teamId: id })}
            trigger={
              <button type="button" className={cn(prop, !team && 'text-ink-3')}>
                {team ? team.name : 'No team'}
              </button>
            }
          />
          <TagPicker
            {...open('tags')}
            value={ticket.tags}
            onChange={tags => patch({ tags })}
            trigger={
              <button type="button" className={cn(prop, 'gap-1')}>
                {ticket.tags.length ? ticket.tags.map(t => <TagChip key={t} name={t} color={ws.tagByName.get(t)?.color} />) : <span className="text-ink-3">Add tags</span>}
              </button>
            }
          />
          <SnoozePicker
            {...open('snooze')}
            snoozedUntil={ticket.snoozedUntil}
            onChange={iso => {
              patch({ snoozedUntil: iso });
              if (iso) toast(`Snoozed until ${new Date(iso).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}`);
            }}
            trigger={
              <button type="button" className={cn(prop, snoozed ? 'text-accent' : 'text-ink-3')} disabled={closed}>
                <Clock size={16} />
                {snoozed ? `Snoozed until ${new Date(ticket.snoozedUntil!).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}` : 'Snooze'}
              </button>
            }
          />
          <SlaChip ticket={ticket} always className="ml-1.5" />
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto bg-paper/40">
        {detail.data ? (
          <Timeline messages={detail.data.messages} customerName={ticket.customerName} />
        ) : (
          <div className="flex flex-col gap-4 px-8 py-6">
            {[0, 1].map(i => (
              <div key={i} className="flex gap-3">
                <Skeleton className="h-9 w-9 rounded-full" />
                <Skeleton className="h-24 flex-1 rounded-lg" />
              </div>
            ))}
          </div>
        )}
      </div>

      <Composer
        ref={composer}
        ticketId={ticket.id}
        customerName={ticket.customerName}
        status={ticket.status}
        disabled={closed}
        onSend={vars => {
          reply.mutate({ ticketId: ticket.id, ...vars });
          if (vars.kind === 'Reply') {
            const p: TicketPatch = { ...(vars.patch ?? {}) };
            if (p.status === undefined && ticket.status !== 'Solved') p.status = 'Pending';
            if (!ticket.assigneeId && p.assigneeId === undefined) p.assigneeId = ws.me.id;
            onPatched?.(applyPatch(ticket, p, ws.me.id));
          }
        }}
      />
    </div>
  );
}

function TicketSkeleton() {
  return (
    <div className="flex h-full flex-col bg-card">
      <div className="border-b border-line px-8 pb-4 pt-5">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="mt-3 h-6 w-2/3" />
        <div className="mt-4 flex gap-3">
          {[80, 72, 110, 70].map(w => (
            <Skeleton key={w} className="h-6" style={{ width: w }} />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-4 px-8 py-6">
        {[0, 1, 2].map(i => (
          <div key={i} className="flex gap-3">
            <Skeleton className="h-9 w-9 rounded-full" />
            <Skeleton className="h-20 flex-1 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}
