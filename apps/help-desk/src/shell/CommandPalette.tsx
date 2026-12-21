import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Article, Buildings, ChartBar, Gear, MagnifyingGlass, Plus, Tray, UserCircle, Users } from '@phosphor-icons/react';
import { Command } from 'cmdk';
import { useState, type ReactNode } from 'react';
import { useNavigate, type NavigateOptions } from '@tanstack/react-router';
import { inboxLink } from '../lib/links';
import { useDebounce } from 'use-debounce';
import { StatusGlyph, ticketRef } from '../glyphs';
import { useSearch } from '../lib/queries';
import { useWorkspace } from '../lib/workspace';
import { Avatar } from '../ui/Avatar';
import { cn } from '../ui/cn';
import { useAppActions } from './actions';

const item =
  'flex h-11 cursor-default select-none items-center gap-3 rounded-md px-3 text-ui text-ink outline-none data-[selected=true]:bg-sunken';
const group =
  '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2.5 [&_[cmdk-group-heading]]:text-micro [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:text-ink-3';

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [query, setQuery] = useState('');
  const [debounced] = useDebounce(query, 160);
  const search = useSearch(debounced);
  const navigate = useNavigate();
  const ws = useWorkspace();
  const { openNewTicket } = useAppActions();

  const go = (target: NavigateOptions) => {
    onOpenChange(false);
    setQuery('');
    navigate(target);
  };
  const run = (fn: () => void) => {
    onOpenChange(false);
    setQuery('');
    fn();
  };

  const nav: { label: string; link: NavigateOptions; icon: ReactNode; hint?: string }[] = [
    { label: 'Your inbox', link: inboxLink('mine'), icon: <Tray size={18} />, hint: String(ws.counts.mine ?? 0) },
    { label: 'Unassigned', link: inboxLink('unassigned'), icon: <Tray size={18} />, hint: String(ws.counts.unassigned ?? 0) },
    { label: 'At risk', link: inboxLink('risk'), icon: <Tray size={18} />, hint: String(ws.counts.risk ?? 0) },
    { label: 'Customers', link: { to: '/customers' }, icon: <Users size={18} /> },
    { label: 'Organizations', link: { to: '/organizations' }, icon: <Buildings size={18} /> },
    { label: 'Knowledge base', link: { to: '/kb' }, icon: <Article size={18} /> },
    { label: 'Reports', link: { to: '/reports' }, icon: <ChartBar size={18} /> },
    { label: 'Settings', link: { to: '/settings/$section', params: { section: 'general' } }, icon: <Gear size={18} /> },
  ];

  const r = search.data;
  const searching = debounced.trim().length > 1;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={v => (onOpenChange(v), v || setQuery(''))}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-[rgb(var(--shadow)/0.3)] backdrop-blur-[1.5px] animate-fade-in dark:bg-black/55" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[12vh] z-[65] w-[640px] max-w-[calc(100vw-24px)] -translate-x-1/2 overflow-hidden rounded-xl border border-line bg-card shadow-pop animate-pop-in"
        >
          <DialogPrimitive.Title className="sr-only">Search</DialogPrimitive.Title>
          <Command shouldFilter={!searching} loop>
            <div className="flex items-center gap-3 border-b border-line px-4">
              <MagnifyingGlass size={18} className="shrink-0 text-ink-3" />
              <Command.Input
                value={query}
                onValueChange={setQuery}
                placeholder="Search tickets, customers and articles, or jump anywhere"
                className="h-14 w-full bg-transparent text-body text-ink outline-none placeholder:text-ink-3"
              />
            </div>
            <Command.List className="max-h-[min(460px,60vh)] overflow-y-auto p-1.5">
              <Command.Empty className="px-4 py-10 text-center text-ui text-ink-3">
                {search.isFetching ? 'Searching…' : 'Nothing matches that. Try a name, an email or a ticket number.'}
              </Command.Empty>

              {searching && r && r.tickets.length > 0 && (
                <Command.Group heading="Tickets" className={group}>
                  {r.tickets.map(t => (
                    <Command.Item key={t.id} value={`ticket-${t.id}`} onSelect={() => go(inboxLink('all', t.id))} className={item}>
                      <StatusGlyph status={t.status} />
                      <span className="font-mono text-[12.5px] text-ink-3">{ticketRef(t.number)}</span>
                      <span className="min-w-0 flex-1 truncate">{t.subject}</span>
                      <span className="shrink-0 truncate text-meta text-ink-3">{t.customerName}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              {searching && r && r.customers.length > 0 && (
                <Command.Group heading="Customers" className={group}>
                  {r.customers.map(c => (
                    <Command.Item key={c.id} value={`customer-${c.id}`} onSelect={() => go({ to: '/customers/$id', params: { id: c.id } })} className={item}>
                      <Avatar name={c.name} size={24} />
                      <span className="min-w-0 flex-1 truncate">{c.name}</span>
                      <span className="shrink-0 truncate text-meta text-ink-3">{c.organizationName ?? c.email}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              {searching && r && r.organizations.length > 0 && (
                <Command.Group heading="Organizations" className={group}>
                  {r.organizations.map(o => (
                    <Command.Item key={o.id} value={`org-${o.id}`} onSelect={() => go({ to: '/organizations/$id', params: { id: o.id } })} className={item}>
                      <Buildings size={18} className="text-ink-3" />
                      <span className="min-w-0 flex-1 truncate">{o.name}</span>
                      <span className="shrink-0 text-meta text-ink-3">{o.domain}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              {searching && r && r.articles.length > 0 && (
                <Command.Group heading="Articles" className={group}>
                  {r.articles.map(a => (
                    <Command.Item key={a.id} value={`article-${a.id}`} onSelect={() => go({ to: '/kb/$articleId', params: { articleId: a.id } })} className={item}>
                      <Article size={18} className="text-ink-3" />
                      <span className="min-w-0 flex-1 truncate">{a.title}</span>
                      <span className="shrink-0 text-meta text-ink-3">{a.status}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}

              {!searching && (
                <>
                  <Command.Group heading="Actions" className={group}>
                    <Command.Item value="new ticket" onSelect={() => run(() => openNewTicket())} className={item}>
                      <Plus size={18} className="text-ink-3" />
                      <span className="flex-1">New ticket</span>
                    </Command.Item>
                    <Command.Item value="my profile signature" onSelect={() => go({ to: '/settings/$section', params: { section: 'agents' } })} className={item}>
                      <UserCircle size={18} className="text-ink-3" />
                      <span className="flex-1">Team members and signatures</span>
                    </Command.Item>
                  </Command.Group>
                  <Command.Group heading="Go to" className={group}>
                    {nav.map(n => (
                      <Command.Item key={n.label} value={`go ${n.label}`} onSelect={() => go(n.link)} className={item}>
                        <span className="text-ink-3">{n.icon}</span>
                        <span className="flex-1">{n.label}</span>
                        {n.hint && <span className={cn('tabular text-meta text-ink-3')}>{n.hint}</span>}
                      </Command.Item>
                    ))}
                    {ws.views.map(v => (
                      <Command.Item key={v.id} value={`view ${v.name}`} onSelect={() => go(inboxLink(`view-${v.id}`))} className={item}>
                        <Tray size={18} className="text-ink-3" />
                        <span className="flex-1">{v.name}</span>
                        <span className="text-meta text-ink-3">View</span>
                      </Command.Item>
                    ))}
                  </Command.Group>
                </>
              )}
            </Command.List>
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
