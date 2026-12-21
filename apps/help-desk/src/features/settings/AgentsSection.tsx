import { Plus } from '@phosphor-icons/react';
import { useState } from 'react';
import { useWorkspace } from '../../lib/workspace';
import type { Agent } from '../../lib/types';
import { Avatar } from '../../ui/Avatar';
import { Badge } from '../../ui/Chip';
import { Button } from '../../ui/Button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from '../../ui/Dialog';
import { Field, Input, Select, Switch } from '../../ui/Form';
import { Card, Table, TableHead, Td, Th, Tr } from '../../ui/Layout';
import { OptionPicker } from '../../ui/OptionPicker';
import { tmpId, useSaveAgent, useSaveMySignature } from './mutations';
import { BlurTextarea, PickerButton, ReadOnlyNote, SectionHeader } from './shared';

const ROLE_OPTIONS = [
  { value: 'Admin', label: 'Admin', hint: 'Can change settings' },
  { value: 'Agent', label: 'Agent', hint: 'Works tickets' },
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AgentsSection() {
  const { agents, me, isAdmin } = useWorkspace();
  const [adding, setAdding] = useState(false);

  return (
    <div>
      <SectionHeader
        title="Team members"
        description="People sign in with their Zite account and are matched to a team member here by email."
        action={
          isAdmin && (
            <Button variant="primary" size="sm" leading={<Plus size={15} weight="bold" />} onClick={() => setAdding(true)}>
              Add team member
            </Button>
          )
        }
      />
      {!isAdmin && <ReadOnlyNote>Only admins can change roles and teams. You can edit your own signature below.</ReadOnlyNote>}

      <Table>
        <TableHead>
          <Th>Name</Th>
          <Th className="w-[120px]">Role</Th>
          <Th className="w-[170px]">Team</Th>
          <Th className="w-[80px]" align="right">
            Active
          </Th>
        </TableHead>
        <tbody>
          {agents.map(a => (
            <AgentRow key={a.id} agent={a} isMe={a.id === me.id} canEdit={isAdmin} />
          ))}
        </tbody>
      </Table>

      <SignatureCard />
      <AddAgentDialog open={adding} onOpenChange={setAdding} />
    </div>
  );
}

function AgentRow({ agent, isMe, canEdit }: { agent: Agent; isMe: boolean; canEdit: boolean }) {
  const { teams, teamById } = useWorkspace();
  const save = useSaveAgent();
  const team = agent.teamId ? teamById.get(agent.teamId) : undefined;
  const pending = agent.id.startsWith('tmp-');
  const editable = canEdit && !pending;

  return (
    <Tr>
      <Td>
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={agent.name} size={28} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate font-medium text-ink">{agent.name}</span>
              {isMe && <Badge>You</Badge>}
            </div>
            <div className="truncate text-meta text-ink-3">{agent.email}</div>
          </div>
        </div>
      </Td>
      <Td>
        <OptionPicker
          options={ROLE_OPTIONS}
          value={agent.role}
          width={240}
          disabled={!editable || isMe}
          onChange={role => role !== agent.role && save.mutate({ id: agent.id, role: role === 'Admin' ? 'Admin' : 'Agent' })}
          trigger={
            <PickerButton disabled={!editable || isMe} title={isMe && canEdit ? 'Another admin has to change your role' : undefined}>
              {agent.role}
            </PickerButton>
          }
        />
      </Td>
      <Td>
        <OptionPicker
          options={[{ value: '', label: 'No team' }, ...teams.map(t => ({ value: t.id, label: t.name }))]}
          value={agent.teamId ?? ''}
          disabled={!editable}
          placeholder="Find a team…"
          onChange={id => save.mutate({ id: agent.id, teamId: id || null })}
          trigger={
            <PickerButton empty={!team} disabled={!editable}>
              {team?.name ?? (editable ? 'Add to team' : 'No team')}
            </PickerButton>
          }
        />
      </Td>
      <Td align="right">
        <div className="flex justify-end">
          <Switch
            label={`${agent.name} is active`}
            checked={agent.active}
            disabled={!editable || isMe}
            onCheckedChange={active => save.mutate({ id: agent.id, active })}
          />
        </div>
      </Td>
    </Tr>
  );
}

function SignatureCard() {
  const { me } = useWorkspace();
  const save = useSaveMySignature();
  return (
    <div className="mt-8">
      <h3 className="text-title text-ink">Your signature</h3>
      <p className="mb-3 mt-0.5 text-ui text-ink-2">Added to the end of your replies. Markdown works, so links and bold text come through.</p>
      <Card padded>
        <BlurTextarea
          id="my-signature"
          key={me.signature}
          value={me.signature}
          placeholder={`Thanks,\n${me.name.split(' ')[0] ?? ''}`}
          onCommit={signature => save.mutate({ signature })}
        />
      </Card>
    </div>
  );
}

function AddAgentDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { teams, agents } = useWorkspace();
  const save = useSaveAgent();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'Admin' | 'Agent'>('Agent');
  const [teamId, setTeamId] = useState('');
  const [tried, setTried] = useState(false);

  const cleanEmail = email.trim().toLowerCase();
  const emailError = !cleanEmail
    ? 'Add their work email'
    : !EMAIL.test(cleanEmail)
      ? 'Enter a valid email address'
      : agents.some(a => a.email === cleanEmail)
        ? 'Someone on the team already uses that email'
        : null;
  const nameError = name.trim() ? null : 'Add their name';

  const reset = () => {
    setName('');
    setEmail('');
    setRole('Agent');
    setTeamId('');
    setTried(false);
  };

  const submit = () => {
    setTried(true);
    if (emailError || nameError) return;
    save.mutate({ tmpId: tmpId(), name: name.trim(), email: cleanEmail, role, teamId: teamId || null });
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={v => {
        if (!v) reset();
        onOpenChange(v);
      }}
    >
      <DialogContent size="sm">
        <DialogHeader title="Add team member" description="They’ll get access the first time they sign in with this email." />
        <form
          onSubmit={e => {
            e.preventDefault();
            submit();
          }}
        >
          <DialogBody className="flex flex-col gap-4">
            <Field label="Name" htmlFor="new-agent-name" error={tried && nameError}>
              <Input id="new-agent-name" value={name} onChange={e => setName(e.target.value)} invalid={tried && Boolean(nameError)} placeholder="Ana Ruiz" />
            </Field>
            <Field label="Email" htmlFor="new-agent-email" error={tried && emailError}>
              <Input
                id="new-agent-email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                invalid={tried && Boolean(emailError)}
                placeholder="ana@yourcompany.com"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Role" htmlFor="new-agent-role">
                <Select id="new-agent-role" value={role} onChange={e => setRole(e.target.value === 'Admin' ? 'Admin' : 'Agent')}>
                  <option value="Agent">Agent</option>
                  <option value="Admin">Admin</option>
                </Select>
              </Field>
              <Field label="Team" htmlFor="new-agent-team">
                <Select id="new-agent-team" value={teamId} onChange={e => setTeamId(e.target.value)}>
                  <option value="">No team</option>
                  {teams.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Add team member
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
