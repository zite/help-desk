import { CaretDown, UserPlus } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { inboxLink } from '../lib/links';
import { toast } from 'sonner';
import { useDebounce } from 'use-debounce';
import { ChannelIcon, PriorityGlyph, ticketRef } from '../glyphs';
import { CHANNELS, PRIORITIES, type Channel, type Priority } from '../lib/constants';
import { useCreateTicket } from '../lib/mutations';
import { useCustomerSearch } from '../lib/queries';
import { useWorkspace } from '../lib/workspace';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { cn } from '../ui/cn';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from '../ui/Dialog';
import { Field, Input, Segmented, Textarea } from '../ui/Form';
import { Kbd } from '../ui/Kbd';
import { OptionPicker } from '../ui/OptionPicker';
import type { NewTicketDefaults } from './actions';

type Requester = { id: string; name: string; email: string } | null;

const chip = 'inline-flex h-9 items-center gap-2 rounded-md border border-control bg-card px-3 text-ui text-ink hover:border-ink-3';

export function NewTicketDialog({ defaults, onClose }: { defaults: NewTicketDefaults | null; onClose: () => void }) {
  const open = defaults !== null;
  const ws = useWorkspace();
  const navigate = useNavigate();
  const create = useCreateTicket();

  const [requester, setRequester] = useState<Requester>(null);
  const [newPerson, setNewPerson] = useState<{ name: string; email: string } | null>(null);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [from, setFrom] = useState<'Customer' | 'Agent'>('Customer');
  const [priority, setPriority] = useState<Priority>('Normal');
  const [channel, setChannel] = useState<Channel>('Phone');
  const [assigneeId, setAssigneeId] = useState<string | null>(ws.me.id);
  const [teamId, setTeamId] = useState<string | null>(ws.me.teamId);
  const [query, setQuery] = useState('');
  const [debounced] = useDebounce(query, 150);
  const customers = useCustomerSearch(debounced, open);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setRequester(defaults?.customerId ? { id: defaults.customerId, name: defaults.customerName ?? 'Customer', email: '' } : null);
    setNewPerson(null);
    setSubject('');
    setBody('');
    setFrom('Customer');
    setPriority('Normal');
    setChannel('Phone');
    setAssigneeId(ws.me.id);
    setTeamId(ws.me.teamId);
    setError(null);
  }, [open]);

  const submit = () => {
    if (!requester && !(newPerson && /\S+@\S+\.\S+/.test(newPerson.email))) return setError('Choose who this ticket is for.');
    if (!subject.trim()) return setError('Add a subject.');
    if (!body.trim()) return setError('Add the first message.');
    const vars = {
      subject: subject.trim(),
      body: body.trim(),
      customerId: requester?.id,
      newCustomer: requester ? undefined : newPerson ?? undefined,
      priority,
      channel,
      assigneeId,
      teamId,
      tags: [],
      firstMessageFrom: from,
    };
    // Close straight away; the toast and navigation follow when the server confirms.
    onClose();
    create.mutate(vars, {
      onSuccess: res => {
        toast.success(`Ticket ${ticketRef(res.ticket.number)} created`, { action: { label: 'Open', onClick: () => navigate(inboxLink('all', res.ticket.id)) } });
        navigate(inboxLink('all', res.ticket.id));
      },
    });
  };

  const people = customers.data?.customers ?? [];
  const assignee = assigneeId ? ws.agentById.get(assigneeId) : null;
  const team = teamId ? ws.teamById.get(teamId) : null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent size="lg">
        <DialogHeader title="New ticket" description="Log a call, a chat or an email, or reach out to a customer first." />
        <DialogBody className="flex flex-col gap-4">
          <Field label="Requester">
            {newPerson ? (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1.3fr_auto]">
                <Input placeholder="Name" value={newPerson.name} onChange={e => setNewPerson({ ...newPerson, name: e.target.value })} />
                <Input placeholder="name@company.com" type="email" value={newPerson.email} onChange={e => setNewPerson({ ...newPerson, email: e.target.value })} />
                <Button variant="ghost" onClick={() => setNewPerson(null)}>
                  Pick existing
                </Button>
              </div>
            ) : (
              <OptionPicker
                value={requester?.id ?? null}
                onChange={id => {
                  const p = people.find(c => c.id === id);
                  if (p) setRequester({ id: p.id, name: p.name, email: p.email });
                }}
                width={520}
                placeholder="Search customers by name, email or company"
                emptyText={customers.isFetching ? 'Searching…' : 'No customers match'}
                onCreate={q => setNewPerson(q.includes('@') ? { name: '', email: q } : { name: q, email: '' })}
                createLabel={q => `Add “${q}” as a new customer`}
                options={people.map(c => ({
                  value: c.id,
                  label: c.name,
                  keywords: [c.email, c.organizationName ?? ''],
                  icon: <Avatar name={c.name} size={22} />,
                  hint: c.organizationName ?? c.email,
                }))}
                trigger={
                  <button type="button" className={cn(chip, 'w-full justify-between')} data-autofocus>
                    {requester ? (
                      <span className="flex min-w-0 items-center gap-2">
                        <Avatar name={requester.name} size={22} />
                        <span className="truncate">{requester.name}</span>
                        {requester.email && <span className="truncate text-ink-3">{requester.email}</span>}
                      </span>
                    ) : (
                      <span className="flex items-center gap-2 text-ink-3">
                        <UserPlus size={16} /> Choose a customer or add a new one
                      </span>
                    )}
                    <CaretDown size={13} className="text-ink-3" />
                  </button>
                }
                onQueryChange={setQuery}
              />
            )}
          </Field>

          <Field label="Subject">
            <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="A short summary, e.g. “Can’t export invoices”" />
          </Field>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-meta font-medium text-ink-2">First message</span>
              <Segmented
                value={from}
                onChange={v => setFrom(v as 'Customer' | 'Agent')}
                options={[
                  { value: 'Customer', label: 'Customer wrote' },
                  { value: 'Agent', label: 'We’re reaching out' },
                ]}
              />
            </div>
            <Textarea
              value={body}
              onChange={e => setBody(e.target.value)}
              minRows={5}
              placeholder={from === 'Customer' ? 'What did they say? Paste the email or summarise the call.' : 'Write the message the customer will receive.'}
              onKeyDown={e => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  submit();
                }
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <OptionPicker
              value={priority}
              onChange={v => setPriority(v as Priority)}
              title="Priority"
              options={PRIORITIES.map((p, i) => ({ value: p, label: p, icon: <PriorityGlyph priority={p} />, shortcut: String(i + 1) }))}
              trigger={
                <button type="button" className={chip}>
                  <PriorityGlyph priority={priority} /> {priority}
                </button>
              }
            />
            <OptionPicker
              value={channel}
              onChange={v => setChannel(v as Channel)}
              title="Channel"
              options={CHANNELS.map(c => ({ value: c, label: c, icon: <ChannelIcon channel={c} /> }))}
              trigger={
                <button type="button" className={chip}>
                  <ChannelIcon channel={channel} /> {channel}
                </button>
              }
            />
            <OptionPicker
              value={assigneeId ?? '__none'}
              onChange={v => setAssigneeId(v === '__none' ? null : v)}
              title="Assignee"
              options={[
                { value: '__none', label: 'Unassigned', icon: <Avatar name={null} size={20} /> },
                ...ws.activeAgents.map(a => ({ value: a.id, label: a.id === ws.me.id ? `${a.name} (you)` : a.name, icon: <Avatar name={a.name} size={20} /> })),
              ]}
              trigger={
                <button type="button" className={chip}>
                  <Avatar name={assignee?.name} size={20} /> {assignee ? assignee.name : 'Unassigned'}
                </button>
              }
            />
            <OptionPicker
              value={teamId ?? '__none'}
              onChange={v => setTeamId(v === '__none' ? null : v)}
              title="Team"
              options={[{ value: '__none', label: 'No team' }, ...ws.teams.map(t => ({ value: t.id, label: t.name }))]}
              trigger={
                <button type="button" className={chip}>
                  {team ? team.name : 'No team'}
                </button>
              }
            />
          </div>
          {error && <p className="text-meta text-danger">{error}</p>}
        </DialogBody>
        <DialogFooter
          start={
            <span className="hidden items-center gap-1.5 text-meta text-ink-3 sm:flex">
              <Kbd keys="mod+enter" /> to create
            </span>
          }
        >
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit}>
            Create ticket
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
