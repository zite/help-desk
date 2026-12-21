import { CaretDown, CheckCircle, Confetti, SortAscending, X } from '@phosphor-icons/react';
import { useEffect, useRef } from 'react';
import { PriorityGlyph, SlaChip, StatusGlyph } from '../../glyphs';
import { timeAgo } from '../../lib/format';
import type { SortKey, TicketPatch, TicketRow } from '../../lib/types';
import { useWorkspace } from '../../lib/workspace';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { cn } from '../../ui/cn';
import { Checkbox, SearchField } from '../../ui/Form';
import { EmptyState, ListSkeleton } from '../../ui/Layout';
import { Menu, MenuContent, MenuLabel, MenuRadioGroup, MenuRadioItem, MenuTrigger } from '../../ui/Menu';
import { AssigneePicker, PriorityPicker, StatusPicker } from './pickers';

const SORT_LABELS: Record<SortKey, string> = {
  waiting: 'Waiting longest',
  recent: 'Latest activity',
  priority: 'Priority',
  sla: 'SLA due soonest',
  created: 'Newest first',
};

export function TicketList({
  queue,
  title,
  emptyText,
  tickets,
  loading,
  selectedId,
  onOpen,
  onHover,
  search,
  onSearch,
  sort,
  onSort,
  checked,
  onCheck,
  onBulk,
  searchRef,
  queueSwitcher,
}: {
  queue: string;
  title: string;
  emptyText: string;
  tickets: TicketRow[];
  loading: boolean;
  selectedId: string | undefined;
  onOpen: (id: string) => void;
  onHover: (id: string) => void;
  search: string;
  onSearch: (v: string) => void;
  sort: SortKey | undefined;
  onSort: (s: SortKey) => void;
  checked: Set<string>;
  onCheck: (ids: Set<string>) => void;
  onBulk: (patch: TicketPatch) => void;
  searchRef: React.RefObject<HTMLInputElement | null>;
  queueSwitcher?: React.ReactNode;
}) {
  const ws = useWorkspace();
  const listRef = useRef<HTMLDivElement>(null);
  const defaultSort: SortKey = queue === 'solved' || queue === 'all' ? 'recent' : 'waiting';
  const activeSort = sort ?? defaultSort;
  const allChecked = tickets.length > 0 && tickets.every(t => checked.has(t.id));

  useEffect(() => {
    if (!selectedId) return;
    listRef.current?.querySelector(`[data-id="${selectedId}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [selectedId]);

  const toggle = (id: string) => {
    const next = new Set(checked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onCheck(next);
  };

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b border-line px-4 pb-3 pt-3.5">
        <div className="mb-2.5 flex items-center gap-2">
          {tickets.length > 0 && (
            <Checkbox checked={allChecked} indeterminate={!allChecked && checked.size > 0} onChange={() => onCheck(allChecked ? new Set() : new Set(tickets.map(t => t.id)))} label="Select all" />
          )}
          {queueSwitcher ?? <h2 className="min-w-0 truncate text-title font-semibold text-ink">{title}</h2>}
          <span className="tabular text-ui text-ink-3">{loading && tickets.length === 0 ? '' : tickets.length}</span>
          <Menu>
            <MenuTrigger asChild>
              <Button variant="ghost" size="xs" className="ml-auto" leading={<SortAscending size={15} />} trailing={<CaretDown size={11} />}>
                <span className="hidden sm:inline">{SORT_LABELS[activeSort]}</span>
              </Button>
            </MenuTrigger>
            <MenuContent align="end">
              <MenuLabel>Sort by</MenuLabel>
              <MenuRadioGroup value={activeSort} onValueChange={v => onSort(v as SortKey)}>
                {(Object.keys(SORT_LABELS) as SortKey[]).map(k => (
                  <MenuRadioItem key={k} value={k}>
                    {SORT_LABELS[k]}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuContent>
          </Menu>
        </div>
        <SearchField inputRef={searchRef} value={search} onChange={onSearch} placeholder="Search this queue  /" onKeyDown={e => e.key === 'Escape' && (e.target as HTMLInputElement).blur()} />
      </div>

      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto" role="listbox" aria-label={title}>
        {loading && tickets.length === 0 ? (
          <ListSkeleton rows={7} />
        ) : tickets.length === 0 ? (
          search ? (
            <EmptyState compact title="No matches" description={`Nothing in ${title.toLowerCase()} matches “${search}”.`} action={<Button variant="secondary" size="sm" onClick={() => onSearch('')}>Clear search</Button>} />
          ) : (
            <EmptyState compact icon={<Confetti size={22} weight="duotone" />} title="You’re all caught up" description={emptyText} />
          )
        ) : (
          tickets.map(t => (
            <Row
              key={t.id}
              t={t}
              selected={t.id === selectedId}
              checked={checked.has(t.id)}
              showAssignee={queue !== 'mine'}
              onOpen={() => onOpen(t.id)}
              onHover={() => onHover(t.id)}
              onCheck={() => toggle(t.id)}
              assigneeName={t.assigneeId ? ws.agentById.get(t.assigneeId)?.name : undefined}
            />
          ))
        )}
      </div>

      {checked.size > 0 && <BulkBar count={checked.size} onClear={() => onCheck(new Set())} onBulk={onBulk} />}
    </div>
  );
}

function Row({
  t,
  selected,
  checked,
  showAssignee,
  assigneeName,
  onOpen,
  onHover,
  onCheck,
}: {
  t: TicketRow;
  selected: boolean;
  checked: boolean;
  showAssignee: boolean;
  assigneeName?: string;
  onOpen: () => void;
  onHover: () => void;
  onCheck: () => void;
}) {
  const urgent = t.priority === 'Urgent' || t.priority === 'High';
  return (
    <div
      data-id={t.id}
      role="option"
      aria-selected={selected}
      onClick={onOpen}
      onMouseEnter={onHover}
      className={cn(
        'group relative flex cursor-default gap-3 border-b border-line px-4 py-3 transition-colors',
        selected ? 'bg-selected' : checked ? 'bg-hover' : 'hover:bg-hover/60',
      )}
    >
      {selected && <span className="absolute inset-y-0 left-0 w-[3px] bg-accent" />}
      <div className="relative mt-0.5 h-8 w-8 shrink-0">
        <Avatar name={t.customerName} size={32} className={cn('transition-opacity', checked ? 'opacity-0' : 'group-hover:opacity-0')} />
        <span className={cn('absolute inset-0 flex items-center justify-center transition-opacity', checked ? 'opacity-100' : 'opacity-0 group-hover:opacity-100')}>
          <Checkbox checked={checked} onChange={onCheck} label={`Select ${t.subject}`} size={18} />
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className={cn('min-w-0 truncate text-ui', t.awaitingAgent ? 'font-semibold text-ink' : 'text-ink-2')}>{t.customerName}</span>
          {t.organizationName && <span className="hidden min-w-0 truncate text-meta text-ink-3 sm:inline">{t.organizationName}</span>}
          <span className="ml-auto shrink-0 text-meta text-ink-3" title={t.lastMessageAt ?? t.createdAt}>
            {timeAgo(t.lastMessageAt ?? t.createdAt)}
          </span>
        </div>
        <div className="mt-0.5 flex items-center gap-1.5">
          <StatusGlyph status={t.status} size={14} />
          {urgent && <PriorityGlyph priority={t.priority} size={14} />}
          <span className={cn('min-w-0 truncate text-ui', t.awaitingAgent ? 'font-semibold text-ink' : 'font-medium text-ink')}>{t.subject}</span>
          {t.awaitingAgent && <span className="h-2 w-2 shrink-0 rounded-full bg-accent" title="Waiting on us" />}
        </div>
        <div className="mt-1 flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate text-meta text-ink-3">{t.preview}</span>
          <SlaChip ticket={t} />
          {showAssignee && <Avatar name={assigneeName} size={20} />}
        </div>
      </div>
    </div>
  );
}

function BulkBar({ count, onClear, onBulk }: { count: number; onClear: () => void; onBulk: (patch: TicketPatch) => void }) {
  return (
    <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-lg bg-ink px-2 py-1.5 text-card shadow-pop animate-bar-in">
      <span className="tabular px-2 text-ui font-medium">{count} selected</span>
      <AssigneePicker value={null} onChange={id => onBulk({ assigneeId: id })} trigger={<button className="h-8 rounded-md px-2.5 text-ui hover:bg-card/15">Assign</button>} />
      <StatusPicker value="" onChange={s => onBulk({ status: s })} trigger={<button className="h-8 rounded-md px-2.5 text-ui hover:bg-card/15">Status</button>} />
      <PriorityPicker value="" onChange={p => onBulk({ priority: p })} trigger={<button className="h-8 rounded-md px-2.5 text-ui hover:bg-card/15">Priority</button>} />
      <button className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-ui hover:bg-card/15" onClick={() => onBulk({ status: 'Solved' })}>
        <CheckCircle size={16} weight="bold" /> Solve
      </button>
      <button className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-card/15" aria-label="Clear selection" onClick={onClear}>
        <X size={15} />
      </button>
    </div>
  );
}
