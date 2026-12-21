import { Clock } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { PriorityGlyph, StatusGlyph } from '../../glyphs';
import { PRIORITIES, SNOOZE_OPTIONS, STATUSES, STATUS_HINT, type Priority, type Status } from '../../lib/constants';
import { useWorkspace } from '../../lib/workspace';
import { Avatar } from '../../ui/Avatar';
import { Swatch } from '../../ui/Chip';
import { OptionPicker } from '../../ui/OptionPicker';

type Controlled = { open?: boolean; onOpenChange?: (v: boolean) => void; trigger: ReactNode; align?: 'start' | 'end' };

export function StatusPicker({ value, onChange, ...rest }: Controlled & { value: string; onChange: (s: Status) => void }) {
  return (
    <OptionPicker
      {...rest}
      title="Status"
      placeholder="Set status…"
      value={value}
      onChange={v => onChange(v as Status)}
      options={STATUSES.map((s, i) => ({ value: s, label: s, icon: <StatusGlyph status={s} />, hint: STATUS_HINT[s], shortcut: String(i + 1) }))}
      width={300}
    />
  );
}

export function PriorityPicker({ value, onChange, ...rest }: Controlled & { value: string; onChange: (p: Priority) => void }) {
  return (
    <OptionPicker
      {...rest}
      title="Priority"
      placeholder="Set priority…"
      value={value}
      onChange={v => onChange(v as Priority)}
      options={PRIORITIES.map((p, i) => ({ value: p, label: p, icon: <PriorityGlyph priority={p} />, shortcut: String(i + 1) }))}
    />
  );
}

export function AssigneePicker({ value, onChange, ...rest }: Controlled & { value: string | null; onChange: (id: string | null) => void }) {
  const ws = useWorkspace();
  return (
    <OptionPicker
      {...rest}
      title="Assignee"
      placeholder="Assign to…"
      value={value ?? '__none'}
      onChange={v => onChange(v === '__none' ? null : v)}
      options={[
        { value: '__none', label: 'Unassigned', icon: <Avatar name={null} size={20} /> },
        ...ws.activeAgents.map(a => ({
          value: a.id,
          label: a.id === ws.me.id ? `${a.name} (you)` : a.name,
          icon: <Avatar name={a.name} size={20} />,
          hint: a.teamId ? ws.teamById.get(a.teamId)?.name : undefined,
          keywords: [a.email],
        })),
      ]}
      width={300}
    />
  );
}

export function TeamPicker({ value, onChange, ...rest }: Controlled & { value: string | null; onChange: (id: string | null) => void }) {
  const ws = useWorkspace();
  return (
    <OptionPicker
      {...rest}
      title="Team"
      placeholder="Move to team…"
      value={value ?? '__none'}
      onChange={v => onChange(v === '__none' ? null : v)}
      options={[{ value: '__none', label: 'No team' }, ...ws.teams.map(t => ({ value: t.id, label: t.name }))]}
    />
  );
}

export function TagPicker({ value, onChange, ...rest }: Controlled & { value: string[]; onChange: (tags: string[]) => void }) {
  const ws = useWorkspace();
  const names = [...new Set([...ws.tags.map(t => t.name), ...value])];
  return (
    <OptionPicker
      {...rest}
      multiple
      title="Tags"
      placeholder="Add or create a tag…"
      value={value}
      onChange={onChange}
      onCreate={q => onChange([...value, q.toLowerCase().replace(/\s+/g, '-')])}
      createLabel={q => `Create tag “${q.toLowerCase().replace(/\s+/g, '-')}”`}
      options={names.map(n => ({ value: n, label: n, icon: <Swatch color={ws.tagByName.get(n)?.color || '#8a857a'} size={9} /> }))}
    />
  );
}

export function SnoozePicker({ snoozedUntil, onChange, ...rest }: Controlled & { snoozedUntil: string | null; onChange: (iso: string | null) => void }) {
  const options = SNOOZE_OPTIONS.map((o, i) => {
    const at = o.at();
    return {
      value: at.toISOString(),
      label: o.label,
      hint: `${at.toLocaleDateString(undefined, { weekday: 'short' })} ${at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`,
      icon: <Clock size={16} className="text-ink-3" />,
      shortcut: String(i + 1),
    };
  });
  return (
    <OptionPicker
      {...rest}
      title="Snooze until"
      placeholder="Snooze…"
      value={null}
      onChange={v => onChange(v === '__wake' ? null : v)}
      options={snoozedUntil ? [{ value: '__wake', label: 'Wake now', icon: <Clock size={16} className="text-accent" /> }, ...options] : options}
      width={300}
    />
  );
}
