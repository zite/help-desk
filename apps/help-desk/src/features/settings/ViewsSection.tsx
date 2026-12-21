import { ArrowDown, ArrowUp, DotsThree, Funnel, PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { useState, type ReactNode } from 'react';
import { ChannelIcon, PriorityGlyph, StatusGlyph } from '../../glyphs';
import { useConfirm } from '../../lib/confirm';
import { CHANNELS, PRIORITIES, STATUSES } from '../../lib/constants';
import type { QueueFilters, SavedView } from '../../lib/types';
import { useWorkspace } from '../../lib/workspace';
import { Avatar, Unassigned } from '../../ui/Avatar';
import { Badge } from '../../ui/Chip';
import { Button } from '../../ui/Button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from '../../ui/Dialog';
import { Field, Input, Switch } from '../../ui/Form';
import { Card, EmptyState } from '../../ui/Layout';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '../../ui/Menu';
import { OptionPicker, type Option } from '../../ui/OptionPicker';
import { tmpId, useDeleteView, useReorderViews, useSaveView } from './mutations';
import { PickerButton, ReadOnlyNote, SectionHeader } from './shared';

type FilterKey = keyof QueueFilters;

function parseFilters(raw: string): QueueFilters {
  try {
    const v: unknown = JSON.parse(raw || '{}');
    if (!v || typeof v !== 'object') return {};
    const out: QueueFilters = {};
    for (const key of ['statuses', 'priorities', 'assigneeIds', 'teamIds', 'tags', 'channels'] as FilterKey[]) {
      const list = (v as Record<string, unknown>)[key];
      if (Array.isArray(list)) out[key] = list.filter((x): x is string => typeof x === 'string');
    }
    return out;
  } catch {
    return {};
  }
}

function orList(items: string[]) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} or ${items[items.length - 1]}`;
}

/** "Open or Pending · Urgent · assigned to me · in Billing · tagged #refund · by Email". */
function useFilterSummary() {
  const { agentById, teamById } = useWorkspace();
  return (f: QueueFilters) => {
    const parts: string[] = [];
    if (f.statuses?.length) parts.push(orList(f.statuses));
    if (f.priorities?.length) parts.push(`${orList(f.priorities)} priority`);
    if (f.assigneeIds?.length)
      parts.push(
        `assigned to ${orList(f.assigneeIds.map(id => (id === 'me' ? 'me' : id === 'none' ? 'nobody' : agentById.get(id)?.name ?? 'a former agent')))}`,
      );
    if (f.teamIds?.length) parts.push(`in ${orList(f.teamIds.map(id => teamById.get(id)?.name ?? 'a deleted team'))}`);
    if (f.tags?.length) parts.push(`tagged ${orList(f.tags.map(t => `#${t}`))}`);
    if (f.channels?.length) parts.push(`via ${orList(f.channels)}`);
    if (!parts.length) return 'Every ticket';
    const text = parts.join(' · ');
    return text[0].toUpperCase() + text.slice(1);
  };
}

export function ViewsSection() {
  const { views, isAdmin, me, agentById } = useWorkspace();
  const [editing, setEditing] = useState<SavedView | 'new' | null>(null);
  const del = useDeleteView();
  const reorder = useReorderViews();
  const share = useSaveView();
  const confirm = useConfirm();
  const summarize = useFilterSummary();

  const canEdit = (v: SavedView) => isAdmin || (v.ownerId === me.id && !v.shared);

  const move = (index: number, dir: -1 | 1) => {
    const ids = views.map(v => v.id);
    const j = index + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[index], ids[j]] = [ids[j], ids[index]];
    reorder.mutate({ ids });
  };

  const remove = async (v: SavedView) => {
    const ok = await confirm({
      title: `Delete “${v.name}”?`,
      description: v.shared ? 'It disappears from everyone’s Queues. Tickets aren’t affected.' : 'It disappears from your Queues. Tickets aren’t affected.',
      confirmLabel: 'Delete view',
      destructive: true,
    });
    if (ok) del.mutate({ id: v.id });
  };

  return (
    <div>
      <SectionHeader
        title="Views"
        description="Saved filters that show up under Queues in the inbox. Shared views appear for the whole team."
        action={
          <Button variant="primary" size="sm" leading={<Plus size={15} weight="bold" />} onClick={() => setEditing('new')}>
            New view
          </Button>
        }
      />
      {!isAdmin && <ReadOnlyNote>Only admins can change shared views or the order. You can keep private views of your own.</ReadOnlyNote>}

      {views.length === 0 ? (
        <EmptyState
          compact
          icon={<Funnel size={22} weight="duotone" />}
          title="No views yet"
          description="Save a filter you check often, like urgent billing tickets, and it sits under Queues."
          action={<Button onClick={() => setEditing('new')}>New view</Button>}
        />
      ) : (
        <Card className="divide-y divide-line overflow-hidden">
          {views.map((v, i) => {
            const pending = v.id.startsWith('tmp-');
            const editable = canEdit(v) && !pending;
            const owner = v.ownerId ? agentById.get(v.ownerId) : undefined;
            return (
              <div key={v.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                {isAdmin && (
                  <div className="flex shrink-0 flex-col">
                    <Button variant="ghost" size="xs" icon aria-label={`Move ${v.name} up`} className="h-5" disabled={i === 0 || pending} onClick={() => move(i, -1)}>
                      <ArrowUp size={13} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      icon
                      aria-label={`Move ${v.name} down`}
                      className="h-5"
                      disabled={i === views.length - 1 || pending}
                      onClick={() => move(i, 1)}
                    >
                      <ArrowDown size={13} />
                    </Button>
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-ui font-medium text-ink">{v.name}</span>
                    {!v.shared && <Badge>{v.ownerId === me.id ? 'Only you' : `Private to ${owner?.name ?? 'someone'}`}</Badge>}
                  </div>
                  <div className="truncate text-meta text-ink-2">{summarize(parseFilters(v.filters))}</div>
                </div>
                <label className="flex shrink-0 items-center gap-2 text-meta text-ink-2">
                  <span className="hidden sm:inline">Shared</span>
                  <Switch label={`Share ${v.name} with the team`} checked={v.shared} disabled={!isAdmin || pending} onCheckedChange={shared => share.mutate({ id: v.id, shared })} />
                </label>
                {editable ? (
                  <Menu>
                    <MenuTrigger asChild>
                      <Button variant="ghost" size="xs" icon aria-label={`Actions for ${v.name}`}>
                        <DotsThree size={18} weight="bold" />
                      </Button>
                    </MenuTrigger>
                    <MenuContent align="end">
                      <MenuItem icon={<PencilSimple size={16} />} onSelect={() => setEditing(v)}>
                        Edit
                      </MenuItem>
                      <MenuSeparator />
                      <MenuItem icon={<Trash size={16} />} destructive onSelect={() => remove(v)}>
                        Delete view
                      </MenuItem>
                    </MenuContent>
                  </Menu>
                ) : (
                  <span className="w-7 shrink-0" />
                )}
              </div>
            );
          })}
        </Card>
      )}

      {editing && <ViewDialog view={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function FilterRow({
  label,
  options,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  options: Option<string>[];
  value: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
}) {
  const names = value.map(v => options.find(o => o.value === v)?.label ?? v);
  return (
    <div className="grid min-h-9 grid-cols-[104px_minmax(0,1fr)] items-center gap-2">
      <span className="text-ui text-ink-3">{label}</span>
      <OptionPicker
        multiple
        options={options}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        trigger={
          <PickerButton empty={!value.length} className="justify-start">
            {value.length ? orList(names) : 'Any'}
          </PickerButton>
        }
      />
    </div>
  );
}

function ViewDialog({ view, onClose }: { view: SavedView | null; onClose: () => void }) {
  const { activeAgents, teams, tags, isAdmin } = useWorkspace();
  const save = useSaveView();
  const summarize = useFilterSummary();
  const [name, setName] = useState(view?.name ?? '');
  const [filters, setFilters] = useState<QueueFilters>(view ? parseFilters(view.filters) : {});
  const [shared, setShared] = useState(view?.shared ?? isAdmin);
  const [tried, setTried] = useState(false);
  const error = name.trim() ? null : 'Give the view a name';

  const set = (key: FilterKey) => (v: string[]) => setFilters(f => ({ ...f, [key]: v }));
  const icon = (n: ReactNode) => <span className="flex text-ink-2">{n}</span>;

  const submit = () => {
    setTried(true);
    if (error) return;
    if (view) save.mutate({ id: view.id, name: name.trim(), filters, ...(isAdmin && { shared }) });
    else save.mutate({ tmpId: tmpId(), name: name.trim(), filters, shared: isAdmin && shared });
    onClose();
  };

  return (
    <Dialog open onOpenChange={v => !v && onClose()}>
      <DialogContent size="md">
        <DialogHeader title={view ? 'Edit view' : 'New view'} description="Tickets that match every filter you set show up in this view." />
        <form
          className="flex min-h-0 flex-col"
          onSubmit={e => {
            e.preventDefault();
            submit();
          }}
        >
          <DialogBody className="flex flex-col gap-4">
            <Field label="Name" htmlFor="view-name" error={tried && error}>
              <Input id="view-name" value={name} onChange={e => setName(e.target.value)} invalid={tried && Boolean(error)} placeholder="Urgent billing" />
            </Field>
            <div className="flex flex-col gap-0.5 rounded-lg bg-sunken px-4 py-3">
              <FilterRow
                label="Status"
                placeholder="Find a status…"
                value={filters.statuses ?? []}
                onChange={set('statuses')}
                options={STATUSES.map(s => ({ value: s, label: s, icon: <StatusGlyph status={s} /> }))}
              />
              <FilterRow
                label="Priority"
                placeholder="Find a priority…"
                value={filters.priorities ?? []}
                onChange={set('priorities')}
                options={PRIORITIES.map(p => ({ value: p, label: p, icon: <PriorityGlyph priority={p} /> }))}
              />
              <FilterRow
                label="Assignee"
                placeholder="Find an agent…"
                value={filters.assigneeIds ?? []}
                onChange={set('assigneeIds')}
                options={[
                  { value: 'me', label: 'Me', hint: 'Whoever is viewing' },
                  { value: 'none', label: 'Unassigned', icon: <Unassigned size={18} /> },
                  ...activeAgents.map(a => ({ value: a.id, label: a.name, icon: <Avatar name={a.name} size={18} /> })),
                ]}
              />
              <FilterRow label="Team" placeholder="Find a team…" value={filters.teamIds ?? []} onChange={set('teamIds')} options={teams.map(t => ({ value: t.id, label: t.name }))} />
              <FilterRow label="Tags" placeholder="Find a tag…" value={filters.tags ?? []} onChange={set('tags')} options={tags.map(t => ({ value: t.name, label: `#${t.name}` }))} />
              <FilterRow
                label="Channel"
                placeholder="Find a channel…"
                value={filters.channels ?? []}
                onChange={set('channels')}
                options={CHANNELS.map(c => ({ value: c, label: c, icon: icon(<ChannelIcon channel={c} />) }))}
              />
            </div>
            {isAdmin && (
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <label htmlFor="view-shared" className="text-ui font-medium text-ink">
                    Share with the team
                  </label>
                  <p className="text-meta text-ink-2">Everyone sees it under Queues. Turn off to keep it to yourself.</p>
                </div>
                <Switch id="view-shared" label="Share with the team" checked={shared} onCheckedChange={setShared} />
              </div>
            )}
          </DialogBody>
          <DialogFooter start={<span className="truncate text-meta text-ink-3">{summarize(filters)}</span>}>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              {view ? 'Save view' : 'Create view'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
