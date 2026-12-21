import { DotsThree, PencilSimple, Plus, Trash, UsersThree } from '@phosphor-icons/react';
import { useState } from 'react';
import { useConfirm } from '../../lib/confirm';
import { plural } from '../../lib/format';
import type { Team } from '../../lib/types';
import { useWorkspace } from '../../lib/workspace';
import { AvatarStack } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from '../../ui/Dialog';
import { Field, Input } from '../../ui/Form';
import { EmptyState, Table, TableHead, Td, Th, Tr } from '../../ui/Layout';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '../../ui/Menu';
import { tmpId, useDeleteTeam, useSaveTeam } from './mutations';
import { ReadOnlyNote, SectionHeader } from './shared';

export function TeamsSection() {
  const { teams, agents, isAdmin } = useWorkspace();
  const [editing, setEditing] = useState<Team | 'new' | null>(null);
  const del = useDeleteTeam();
  const confirm = useConfirm();

  const remove = async (t: Team) => {
    const ok = await confirm({
      title: `Delete ${t.name}?`,
      description: 'Its members stay on the desk without a team. A team that still has tickets can’t be deleted: move them first.',
      confirmLabel: 'Delete team',
      destructive: true,
    });
    if (ok) del.mutate({ id: t.id });
  };

  return (
    <div>
      <SectionHeader
        title="Teams"
        description="Group agents by what they handle. Each team gets its own queue in the inbox."
        action={
          isAdmin && (
            <Button variant="primary" size="sm" leading={<Plus size={15} weight="bold" />} onClick={() => setEditing('new')}>
              New team
            </Button>
          )
        }
      />
      {!isAdmin && <ReadOnlyNote />}

      {teams.length === 0 ? (
        <EmptyState
          compact
          icon={<UsersThree size={22} weight="duotone" />}
          title="No teams yet"
          description="Teams route tickets to the right people, like Billing or Technical."
          action={isAdmin && <Button onClick={() => setEditing('new')}>New team</Button>}
        />
      ) : (
        <Table>
          <TableHead>
            <Th>Team</Th>
            <Th className="w-[200px]">Members</Th>
            {isAdmin && <Th className="w-12" />}
          </TableHead>
          <tbody>
            {teams.map(t => {
              const members = agents.filter(a => a.teamId === t.id);
              return (
                <Tr key={t.id}>
                  <Td>
                    <div className="font-medium text-ink">{t.name}</div>
                    {t.description && <div className="truncate text-meta text-ink-3">{t.description}</div>}
                  </Td>
                  <Td>
                    <div className="flex items-center gap-2">
                      {members.length > 0 && <AvatarStack names={members.map(m => m.name)} size={22} max={4} />}
                      <span className="tabular text-ui text-ink-2">{members.length ? plural(members.length, 'member') : 'No members'}</span>
                    </div>
                  </Td>
                  {isAdmin && (
                    <Td align="right">
                      <Menu>
                        <MenuTrigger asChild>
                          <Button variant="ghost" size="xs" icon aria-label={`Actions for ${t.name}`} disabled={t.id.startsWith('tmp-')}>
                            <DotsThree size={18} weight="bold" />
                          </Button>
                        </MenuTrigger>
                        <MenuContent align="end">
                          <MenuItem icon={<PencilSimple size={16} />} onSelect={() => setEditing(t)}>
                            Rename
                          </MenuItem>
                          <MenuSeparator />
                          <MenuItem icon={<Trash size={16} />} destructive onSelect={() => remove(t)}>
                            Delete team
                          </MenuItem>
                        </MenuContent>
                      </Menu>
                    </Td>
                  )}
                </Tr>
              );
            })}
          </tbody>
        </Table>
      )}

      {editing && <TeamDialog team={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function TeamDialog({ team, onClose }: { team: Team | null; onClose: () => void }) {
  const { teams } = useWorkspace();
  const save = useSaveTeam();
  const [name, setName] = useState(team?.name ?? '');
  const [description, setDescription] = useState(team?.description ?? '');
  const [tried, setTried] = useState(false);

  const clean = name.trim();
  const error = !clean ? 'Give the team a name' : teams.some(t => t.id !== team?.id && t.name.toLowerCase() === clean.toLowerCase()) ? `There’s already a team called ${clean}` : null;

  const submit = () => {
    setTried(true);
    if (error) return;
    if (team) save.mutate({ id: team.id, name: clean, description: description.trim() });
    else save.mutate({ tmpId: tmpId(), name: clean, description: description.trim() });
    onClose();
  };

  return (
    <Dialog open onOpenChange={v => !v && onClose()}>
      <DialogContent size="sm">
        <DialogHeader title={team ? 'Rename team' : 'New team'} />
        <form
          onSubmit={e => {
            e.preventDefault();
            submit();
          }}
        >
          <DialogBody className="flex flex-col gap-4">
            <Field label="Name" htmlFor="team-name" error={tried && error}>
              <Input id="team-name" value={name} onChange={e => setName(e.target.value)} invalid={tried && Boolean(error)} placeholder="Billing" />
            </Field>
            <Field label="Description" htmlFor="team-desc" hint="Optional. What this team looks after.">
              <Input id="team-desc" value={description} onChange={e => setDescription(e.target.value)} placeholder="Invoices, refunds and plan changes" />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              {team ? 'Save' : 'Create team'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
