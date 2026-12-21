import { CaretDown, Tray } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from '@tanstack/react-router';
import { inboxLink } from '../../lib/links';
import { useDebounce } from 'use-debounce';
import { useHotkeys } from '../../lib/hotkeys';
import { belongsIn, useTicketActions } from '../../lib/mutations';
import { usePrefetchTicket, useTickets } from '../../lib/queries';
import type { SortKey, TicketRow } from '../../lib/types';
import { useWorkspace } from '../../lib/workspace';
import { Kbd } from '../../ui/Kbd';
import { EmptyState } from '../../ui/Layout';
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from '../../ui/Menu';
import { CustomerPanel } from './CustomerPanel';
import { BUILT_IN_QUEUES, QueueRail, useQueueMeta } from './queues';
import { TicketList } from './TicketList';
import { TicketView } from './TicketView';

const PANEL_KEY = 'help-desk:customer-panel';

export function InboxPage() {
  const { queue = 'mine', ticketId } = useParams({ strict: false });
  const navigate = useNavigate();
  const ws = useWorkspace();
  const meta = useQueueMeta(queue);
  const [search, setSearch] = useState('');
  const [debounced] = useDebounce(search, 200);
  const [sort, setSort] = useState<SortKey | undefined>(undefined);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [panelOpen, setPanelOpen] = useState(() => localStorage.getItem(PANEL_KEY) !== 'closed');
  const searchRef = useRef<HTMLInputElement>(null);
  const list = useTickets(queue, debounced, sort);
  const tickets = list.data?.tickets ?? [];
  const prefetch = usePrefetchTicket();
  const actions = useTicketActions(ws.me.id);

  // Switching queues starts fresh.
  useEffect(() => {
    setSearch('');
    setSort(undefined);
    setChecked(new Set());
  }, [queue]);

  // On wide screens the first ticket opens on its own: no empty pane to click through.
  useEffect(() => {
    if (!ticketId && tickets.length > 0 && window.innerWidth >= 768) {
      navigate({ ...inboxLink(queue, tickets[0].id), replace: true });
    }
  }, [ticketId, tickets.length > 0, queue]);

  // Warm the neighbours so J/K opens instantly.
  const index = ticketId ? tickets.findIndex(t => t.id === ticketId) : -1;
  useEffect(() => {
    if (index < 0) return;
    if (tickets[index + 1]) prefetch(tickets[index + 1].id);
    if (tickets[index - 1]) prefetch(tickets[index - 1].id);
  }, [index, tickets]);

  const open = (id: string) => navigate(inboxLink(queue, id));
  const step = (dir: 1 | -1) => {
    if (tickets.length === 0) return;
    const next = index < 0 ? tickets[0] : tickets[Math.min(tickets.length - 1, Math.max(0, index + dir))];
    if (next) open(next.id);
  };

  const togglePanel = () =>
    setPanelOpen(v => {
      localStorage.setItem(PANEL_KEY, v ? 'closed' : 'open');
      return !v;
    });

  /** When a change takes the open ticket out of this queue, move straight on to the next one. */
  const onPatched = (next: TicketRow) => {
    if (belongsIn(queue, next, ws.me.id) !== false) return;
    const i = tickets.findIndex(t => t.id === next.id);
    const neighbour = tickets[i + 1] ?? tickets[i - 1];
    navigate({ ...inboxLink(queue, neighbour?.id), replace: true });
  };

  useHotkeys({
    j: () => step(1),
    k: () => step(-1),
    down: () => step(1),
    up: () => step(-1),
    '/': () => searchRef.current?.focus(),
    x: () => {
      if (!ticketId) return;
      const next = new Set(checked);
      if (next.has(ticketId)) next.delete(ticketId);
      else next.add(ticketId);
      setChecked(next);
    },
  });

  const queueSwitcher = (
    <Menu>
      <MenuTrigger asChild>
        <button type="button" className="flex min-w-0 items-center gap-1.5 rounded-md text-title font-semibold text-ink lg:pointer-events-none">
          <span className="truncate">{meta.label}</span>
          <CaretDown size={13} className="shrink-0 text-ink-3 lg:hidden" />
        </button>
      </MenuTrigger>
      <MenuContent>
        <MenuLabel>Queues</MenuLabel>
        {BUILT_IN_QUEUES.map(q => (
          <MenuItem key={q.id} icon={q.icon} hint={q.counted ? String(ws.counts[q.id] ?? 0) : undefined} onSelect={() => navigate(inboxLink(q.id))}>
            {q.label}
          </MenuItem>
        ))}
        {ws.views.length > 0 && <MenuSeparator />}
        {ws.views.map(v => (
          <MenuItem key={v.id} onSelect={() => navigate(inboxLink(`view-${v.id}`))}>
            {v.name}
          </MenuItem>
        ))}
        {ws.teams.length > 0 && <MenuSeparator />}
        {ws.teams.map(t => (
          <MenuItem key={t.id} hint={String(ws.counts[`team-${t.id}`] ?? 0)} onSelect={() => navigate(inboxLink(`team-${t.id}`))}>
            {t.name}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );

  return (
    <div className="flex h-full min-h-0">
      <aside className="hidden w-[232px] shrink-0 lg:block">
        <QueueRail />
      </aside>

      <section className={`${ticketId ? 'hidden md:flex' : 'flex'} w-full min-w-0 flex-col border-line bg-card md:w-[380px] md:shrink-0 md:border-r lg:border-l xl:w-[400px]`}>
        <TicketList
          queue={queue}
          title={meta.label}
          emptyText={meta.empty}
          tickets={tickets}
          loading={list.isPending}
          selectedId={ticketId}
          onOpen={open}
          onHover={prefetch}
          search={search}
          onSearch={setSearch}
          sort={sort}
          onSort={setSort}
          checked={checked}
          onCheck={setChecked}
          onBulk={patch => {
            const ids = [...checked];
            actions.patchMany(ids, patch);
            setChecked(new Set());
          }}
          searchRef={searchRef}
          queueSwitcher={queueSwitcher}
        />
      </section>

      <section className={`${ticketId ? 'flex' : 'hidden md:flex'} min-w-0 flex-1 flex-col`}>
        {ticketId ? (
          <TicketView
            key={ticketId}
            ticketId={ticketId}
            onPatched={onPatched}
            onBack={() => navigate(inboxLink(queue))}
            panelOpen={panelOpen}
            onTogglePanel={togglePanel}
          />
        ) : (
          <div className="grid h-full place-items-center bg-card">
            <EmptyState
              icon={<Tray size={22} weight="duotone" />}
              title={tickets.length ? 'Pick a ticket' : 'Inbox zero'}
              description={
                tickets.length ? (
                  <span className="inline-flex items-center gap-1.5">
                    Press <Kbd>J</Kbd> to open the first one.
                  </span>
                ) : (
                  'Nothing needs you here. New tickets land in Unassigned.'
                )
              }
            />
          </div>
        )}
      </section>

      {ticketId && panelOpen && (
        <aside className="hidden w-[320px] shrink-0 overflow-y-auto border-l border-line bg-paper xl:block">
          <CustomerPanel ticketId={ticketId} />
        </aside>
      )}
    </div>
  );
}
