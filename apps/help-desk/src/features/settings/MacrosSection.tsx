import { DotsThree, Lightning, PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { useState } from 'react';
import { useConfirm } from '../../lib/confirm';
import { PRIORITIES, STATUSES } from '../../lib/constants';
import { plural } from '../../lib/format';
import type { Macro } from '../../lib/types';
import { useWorkspace } from '../../lib/workspace';
import { Button } from '../../ui/Button';
import { TagChip } from '../../ui/Chip';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from '../../ui/Dialog';
import { Field, Input, Select, Textarea } from '../../ui/Form';
import { Card, EmptyState } from '../../ui/Layout';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '../../ui/Menu';
import { OptionPicker } from '../../ui/OptionPicker';
import { tmpId, useDeleteMacro, useSaveMacro } from './mutations';
import { PickerButton, ReadOnlyNote, SectionHeader } from './shared';

type StatusValue = (typeof STATUSES)[number];
type PriorityValue = (typeof PRIORITIES)[number];

const asStatus = (v: string | null): StatusValue | null => STATUSES.find(s => s === v) ?? null;
const asPriority = (v: string | null): PriorityValue | null => PRIORITIES.find(p => p === v) ?? null;

export function actionsSummary(m: Pick<Macro, 'setStatus' | 'setPriority' | 'addTags'>) {
  const parts: string[] = [];
  if (m.setStatus) parts.push(`Sets ${m.setStatus}`);
  if (m.setPriority) parts.push(`${m.setStatus ? 'priority' : 'Sets priority'} ${m.setPriority}`);
  if (m.addTags.length) parts.push(`${parts.length ? 'adds' : 'Adds'} ${m.addTags.map(t => `#${t}`).join(', ')}`);
  return parts.join(' · ');
}

function preview(body: string) {
  return body.replace(/[#>*_`~[\]()!-]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function MacrosSection() {
  const { macros, isAdmin } = useWorkspace();
  const [editing, setEditing] = useState<Macro | 'new' | null>(null);
  const del = useDeleteMacro();
  const confirm = useConfirm();

  const remove = async (m: Macro) => {
    const ok = await confirm({ title: `Delete “${m.title}”?`, description: 'Agents won’t be able to apply it any more. Replies already sent stay as they are.', confirmLabel: 'Delete macro', destructive: true });
    if (ok) del.mutate({ id: m.id });
  };

  return (
    <div>
      <SectionHeader
        title="Macros"
        description="Saved replies that can also set the status, priority and tags in one step. Agents apply them with M."
        action={
          isAdmin && (
            <Button variant="primary" size="sm" leading={<Plus size={15} weight="bold" />} onClick={() => setEditing('new')}>
              New macro
            </Button>
          )
        }
      />
      {!isAdmin && <ReadOnlyNote />}

      {macros.length === 0 ? (
        <EmptyState
          compact
          icon={<Lightning size={22} weight="duotone" />}
          title="No macros yet"
          description="Write the answers your team sends every day once, and reply in a keystroke."
          action={isAdmin && <Button onClick={() => setEditing('new')}>New macro</Button>}
        />
      ) : (
        <Card className="divide-y divide-line overflow-hidden">
          {macros.map(m => {
            const summary = actionsSummary(m);
            const pending = m.id.startsWith('tmp-');
            return (
              <div
                key={m.id}
                role={isAdmin ? 'button' : undefined}
                tabIndex={isAdmin && !pending ? 0 : undefined}
                onClick={() => isAdmin && !pending && setEditing(m)}
                onKeyDown={e => e.key === 'Enter' && isAdmin && !pending && setEditing(m)}
                className={isAdmin ? 'flex cursor-pointer items-start gap-4 px-5 py-3.5 transition-colors hover:bg-hover/60 focus-visible:bg-hover/60 focus-visible:outline-none' : 'flex items-start gap-4 px-5 py-3.5'}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-ui font-medium text-ink">{m.title}</div>
                  {m.body && <div className="truncate text-meta text-ink-2">{preview(m.body)}</div>}
                  {summary && (
                    <div className="mt-1 flex items-center gap-1.5 text-meta text-ink-3">
                      <Lightning size={13} className="shrink-0" />
                      <span className="truncate">{summary}</span>
                    </div>
                  )}
                </div>
                <span className="tabular shrink-0 pt-0.5 text-meta text-ink-3">{m.uses ? plural(m.uses, 'use') : 'Not used yet'}</span>
                {isAdmin && (
                  <div onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
                    <Menu>
                      <MenuTrigger asChild>
                        <Button variant="ghost" size="xs" icon aria-label={`Actions for ${m.title}`} disabled={pending}>
                          <DotsThree size={18} weight="bold" />
                        </Button>
                      </MenuTrigger>
                      <MenuContent align="end">
                        <MenuItem icon={<PencilSimple size={16} />} onSelect={() => setEditing(m)}>
                          Edit
                        </MenuItem>
                        <MenuSeparator />
                        <MenuItem icon={<Trash size={16} />} destructive onSelect={() => remove(m)}>
                          Delete macro
                        </MenuItem>
                      </MenuContent>
                    </Menu>
                  </div>
                )}
              </div>
            );
          })}
        </Card>
      )}

      {editing && <MacroDialog macro={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function MacroDialog({ macro, onClose }: { macro: Macro | null; onClose: () => void }) {
  const { tags, tagByName } = useWorkspace();
  const save = useSaveMacro();
  const [title, setTitle] = useState(macro?.title ?? '');
  const [body, setBody] = useState(macro?.body ?? '');
  const [setStatus, setSetStatus] = useState<StatusValue | null>(asStatus(macro?.setStatus ?? null));
  const [setPriority, setSetPriority] = useState<PriorityValue | null>(asPriority(macro?.setPriority ?? null));
  const [addTags, setAddTags] = useState<string[]>(macro?.addTags ?? []);
  const [extraTags, setExtraTags] = useState<string[]>([]);
  const [tried, setTried] = useState(false);

  const titleError = title.trim() ? null : 'Give the macro a title';
  const emptyError = !body.trim() && !setStatus && !setPriority && addTags.length === 0 ? 'Add reply text or at least one action' : null;
  const tagOptions = [...new Set([...tags.map(t => t.name), ...extraTags, ...addTags])].map(name => ({ value: name, label: `#${name}` }));

  const submit = () => {
    setTried(true);
    if (titleError || emptyError) return;
    const fields = { title: title.trim(), body, setStatus, setPriority, addTags };
    if (macro) save.mutate({ id: macro.id, ...fields });
    else save.mutate({ tmpId: tmpId(), ...fields });
    onClose();
  };

  const summary = actionsSummary({ setStatus, setPriority, addTags });

  return (
    <Dialog open onOpenChange={v => !v && onClose()}>
      <DialogContent size="md">
        <DialogHeader title={macro ? 'Edit macro' : 'New macro'} />
        <form
          className="flex min-h-0 flex-col"
          onSubmit={e => {
            e.preventDefault();
            submit();
          }}
        >
          <DialogBody className="flex flex-col gap-4">
            <Field label="Title" htmlFor="macro-title" error={tried && titleError}>
              <Input id="macro-title" value={title} onChange={e => setTitle(e.target.value)} invalid={tried && Boolean(titleError)} placeholder="Refund issued" />
            </Field>
            <Field
              label="Reply"
              htmlFor="macro-body"
              hint={
                <>
                  <code className="font-mono text-[12px] text-ink-2">{'{{first_name}}'}</code> is replaced with the customer’s first name. Markdown works.
                </>
              }
            >
              <Textarea
                id="macro-body"
                value={body}
                onChange={e => setBody(e.target.value)}
                minRows={6}
                placeholder={'Hi {{first_name}},\n\nI’ve issued a full refund. It should reach your account in 5–7 business days.'}
              />
            </Field>

            <div className="rounded-lg bg-sunken p-4">
              <div className="mb-3 text-micro font-semibold uppercase text-ink-3">Also apply</div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Set status" htmlFor="macro-status">
                  <Select id="macro-status" value={setStatus ?? ''} onChange={e => setSetStatus(asStatus(e.target.value))}>
                    <option value="">Don’t change</option>
                    {STATUSES.map(s => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Set priority" htmlFor="macro-priority">
                  <Select id="macro-priority" value={setPriority ?? ''} onChange={e => setSetPriority(asPriority(e.target.value))}>
                    <option value="">Don’t change</option>
                    {PRIORITIES.map(p => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <div className="mt-3 flex flex-col gap-1.5">
                <span className="text-meta font-medium text-ink-2">Add tags</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {addTags.map(t => (
                    <TagChip key={t} name={t} color={tagByName.get(t)?.color || null} onRemove={() => setAddTags(addTags.filter(x => x !== t))} />
                  ))}
                  <OptionPicker
                    multiple
                    options={tagOptions}
                    value={addTags}
                    onChange={setAddTags}
                    placeholder="Find or create a tag…"
                    onCreate={q => {
                      const name = q.trim().toLowerCase().replace(/,/g, '');
                      if (!name) return;
                      setExtraTags(x => [...x, name]);
                      setAddTags(x => (x.includes(name) ? x : [...x, name]));
                    }}
                    createLabel={q => `Create #${q.toLowerCase()}`}
                    trigger={<PickerButton empty>{addTags.length ? 'Edit tags' : 'Add tag'}</PickerButton>}
                  />
                </div>
              </div>
            </div>
            {tried && emptyError && <p className="text-meta text-danger">{emptyError}</p>}
          </DialogBody>
          <DialogFooter start={summary && <span className="truncate text-meta text-ink-3">{summary}</span>}>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              {macro ? 'Save macro' : 'Create macro'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
