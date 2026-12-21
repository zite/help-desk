import { Check, DotsThree, PencilSimple, Plus, Tag as TagIcon, Trash } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { useConfirm } from '../../lib/confirm';
import { TAG_COLORS } from '../../lib/constants';
import { plural } from '../../lib/format';
import type { Tag } from '../../lib/types';
import { useWorkspace } from '../../lib/workspace';
import { Button } from '../../ui/Button';
import { Swatch, TagChip } from '../../ui/Chip';
import { cn } from '../../ui/cn';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from '../../ui/Dialog';
import { Field, Input, SearchField } from '../../ui/Form';
import { EmptyState, Skeleton, Table, TableHead, Td, Th, Tr } from '../../ui/Layout';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '../../ui/Menu';
import { Popover, PopoverContent, PopoverTrigger } from '../../ui/Popover';
import { tmpId, useDeleteTag, useSaveTag, useTagUsage } from './mutations';
import { ReadOnlyNote, SectionHeader } from './shared';

const DEFAULT_COLOR = '#8a857a';

function tagNameError(raw: string, tags: Tag[], selfId?: string) {
  const name = raw.trim().toLowerCase();
  if (!name) return 'Give the tag a name';
  if (name.includes(',')) return 'Tag names can’t contain commas';
  if (name.length > 40) return 'Keep tag names under 40 characters';
  if (tags.some(t => t.id !== selfId && t.name === name)) return `There’s already a tag called #${name}`;
  return null;
}

export function TagsSection() {
  const { tags, isAdmin } = useWorkspace();
  const usage = useTagUsage();
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? tags.filter(t => t.name.includes(q)) : tags;
  }, [tags, query]);

  return (
    <div>
      <SectionHeader
        title="Tags"
        description="Label tickets so they’re easy to find and report on. Renaming or deleting a tag updates every ticket that has it."
        action={
          isAdmin && (
            <Button variant="primary" size="sm" leading={<Plus size={15} weight="bold" />} onClick={() => setCreating(true)}>
              New tag
            </Button>
          )
        }
      />
      {!isAdmin && <ReadOnlyNote />}

      {tags.length === 0 ? (
        <EmptyState
          compact
          icon={<TagIcon size={22} weight="duotone" />}
          title="No tags yet"
          description="Tags appear here as your team adds them to tickets, or create some now."
          action={isAdmin && <Button onClick={() => setCreating(true)}>New tag</Button>}
        />
      ) : (
        <>
          {tags.length > 8 && <SearchField value={query} onChange={setQuery} placeholder="Find a tag" className="mb-3 max-w-[320px]" />}
          <Table>
            <TableHead>
              <Th>Tag</Th>
              <Th className="w-[140px]" align="right">
                Tickets
              </Th>
              {isAdmin && <Th className="w-12" />}
            </TableHead>
            <tbody>
              {shown.map(t => (
                <TagRow key={t.id} tag={t} count={usage.data?.usage[t.name]} loading={usage.isLoading} canEdit={isAdmin} />
              ))}
              {shown.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-ui text-ink-3">
                    No tags match “{query}”
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </>
      )}

      {creating && <NewTagDialog onClose={() => setCreating(false)} />}
    </div>
  );
}

function ColorPicker({ value, onChange, disabled, label }: { value: string; onChange: (c: string) => void; disabled?: boolean; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={v => !disabled && setOpen(v)}>
      <PopoverTrigger asChild disabled={disabled}>
        <button
          type="button"
          aria-label={label}
          className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-sm', !disabled && 'hover:bg-hover')}
        >
          <Swatch color={value || DEFAULT_COLOR} size={12} />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2">
        <div className="grid grid-cols-5 gap-1">
          {TAG_COLORS.map(c => (
            <button
              key={c}
              type="button"
              aria-label={`Use colour ${c}`}
              onClick={() => {
                onChange(c);
                setOpen(false);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-sm hover:bg-hover"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full text-on-accent" style={{ background: c }}>
                {c === value && <Check size={11} weight="bold" />}
              </span>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function TagRow({ tag, count, loading, canEdit }: { tag: Tag; count: number | undefined; loading: boolean; canEdit: boolean }) {
  const { tags } = useWorkspace();
  const save = useSaveTag();
  const del = useDeleteTag();
  const confirm = useConfirm();
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(tag.name);
  const pending = tag.id.startsWith('tmp-');
  const editable = canEdit && !pending;
  const error = renaming ? tagNameError(draft, tags, tag.id) : null;

  const commitRename = () => {
    const name = draft.trim().toLowerCase();
    if (name === tag.name || error) {
      setDraft(tag.name);
      setRenaming(false);
      return;
    }
    save.mutate({ id: tag.id, name, color: tag.color, previousName: tag.name });
    setRenaming(false);
  };

  const remove = async () => {
    const n = count ?? 0;
    const ok = await confirm({
      title: `Delete #${tag.name}?`,
      description: n ? `It will be removed from ${plural(n, 'ticket')}, and from any macro or view that uses it.` : 'No tickets use it. Macros and views that add it will stop doing so.',
      confirmLabel: 'Delete tag',
      destructive: true,
    });
    if (ok) del.mutate({ id: tag.id, name: tag.name });
  };

  return (
    <Tr>
      <Td>
        <div className="flex min-w-0 items-center gap-2">
          <ColorPicker
            value={tag.color}
            disabled={!editable}
            label={`Colour for #${tag.name}`}
            onChange={color => color !== tag.color && save.mutate({ id: tag.id, name: tag.name, color })}
          />
          {renaming ? (
            <div className="flex min-w-0 flex-1 flex-col gap-1 py-1">
              <Input
                autoFocus
                value={draft}
                invalid={Boolean(error)}
                aria-label="Tag name"
                className="h-8 max-w-[280px]"
                onChange={e => setDraft(e.target.value)}
                onBlur={commitRename}
                onKeyDown={e => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                  if (e.key === 'Escape') {
                    setDraft(tag.name);
                    setRenaming(false);
                  }
                }}
              />
              {error && draft.trim().toLowerCase() !== tag.name && <span className="text-meta text-danger">{error}</span>}
            </div>
          ) : (
            <TagChip name={tag.name} color={tag.color || null} />
          )}
        </div>
      </Td>
      <Td align="right">
        {count === undefined && loading ? <Skeleton className="ml-auto h-3.5 w-8" /> : <span className="text-ink-2">{(count ?? 0).toLocaleString()}</span>}
      </Td>
      {canEdit && (
        <Td align="right">
          <Menu>
            <MenuTrigger asChild>
              <Button variant="ghost" size="xs" icon aria-label={`Actions for #${tag.name}`} disabled={!editable}>
                <DotsThree size={18} weight="bold" />
              </Button>
            </MenuTrigger>
            <MenuContent align="end">
              <MenuItem
                icon={<PencilSimple size={16} />}
                onSelect={() => {
                  setDraft(tag.name);
                  setRenaming(true);
                }}
              >
                Rename
              </MenuItem>
              <MenuSeparator />
              <MenuItem icon={<Trash size={16} />} destructive onSelect={remove}>
                Delete tag
              </MenuItem>
            </MenuContent>
          </Menu>
        </Td>
      )}
    </Tr>
  );
}

function NewTagDialog({ onClose }: { onClose: () => void }) {
  const { tags } = useWorkspace();
  const save = useSaveTag();
  const [name, setName] = useState('');
  const [color, setColor] = useState(TAG_COLORS[tags.length % TAG_COLORS.length]);
  const [tried, setTried] = useState(false);
  const error = tagNameError(name, tags);

  const submit = () => {
    setTried(true);
    if (error) return;
    save.mutate({ tmpId: tmpId(), name: name.trim().toLowerCase(), color });
    onClose();
  };

  return (
    <Dialog open onOpenChange={v => !v && onClose()}>
      <DialogContent size="sm">
        <DialogHeader title="New tag" description="Tags are lowercase, like billing or refund." />
        <form
          onSubmit={e => {
            e.preventDefault();
            submit();
          }}
        >
          <DialogBody className="flex flex-col gap-4">
            <Field label="Name" htmlFor="tag-name" error={tried && error}>
              <Input id="tag-name" value={name} onChange={e => setName(e.target.value)} invalid={tried && Boolean(error)} placeholder="refund" />
            </Field>
            <Field label="Colour">
              <div className="flex flex-wrap gap-1">
                {TAG_COLORS.map(c => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Use colour ${c}`}
                    aria-pressed={c === color}
                    onClick={() => setColor(c)}
                    className={cn('flex h-8 w-8 items-center justify-center rounded-sm', c === color ? 'bg-sunken ring-1 ring-inset ring-line-strong' : 'hover:bg-hover')}
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full text-on-accent" style={{ background: c }}>
                      {c === color && <Check size={11} weight="bold" />}
                    </span>
                  </button>
                ))}
              </div>
            </Field>
            {name.trim() && (
              <div className="flex items-center gap-2 text-meta text-ink-3">
                Preview <TagChip name={name.trim().toLowerCase()} color={color} />
              </div>
            )}
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Create tag
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
