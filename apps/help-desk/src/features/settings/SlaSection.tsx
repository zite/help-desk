import { useState } from 'react';
import { PriorityLabel } from '../../glyphs';
import { PRIORITIES, type Priority } from '../../lib/constants';
import { duration } from '../../lib/format';
import { useWorkspace } from '../../lib/workspace';
import { cn } from '../../ui/cn';
import { Input, Switch } from '../../ui/Form';
import { Table, TableHead, Td, Th, Tr } from '../../ui/Layout';
import { useSaveSlaPolicy } from './mutations';
import { ReadOnlyNote, SectionHeader, parseDuration } from './shared';

const MAX_MINUTES = 60 * 24 * 90;

/** Shown, and written on first save, for a priority that has no policy row yet. */
const FALLBACK: Record<Priority, { first: number; resolve: number }> = {
  Urgent: { first: 60, resolve: 480 },
  High: { first: 240, resolve: 1440 },
  Normal: { first: 480, resolve: 2880 },
  Low: { first: 1440, resolve: 5760 },
};

export function SlaSection() {
  const { slaPolicies, isAdmin } = useWorkspace();
  const save = useSaveSlaPolicy();

  return (
    <div>
      <SectionHeader
        title="SLA policies"
        description="Response targets for each priority. Both are measured from when the ticket was opened, and a ticket is at risk in its last hour."
      />
      {!isAdmin && <ReadOnlyNote />}

      <Table>
        <TableHead>
          <Th>Priority</Th>
          <Th className="w-[180px]">First reply</Th>
          <Th className="w-[180px]">Resolution</Th>
          <Th className="w-[80px]" align="right">
            Active
          </Th>
        </TableHead>
        <tbody>
          {PRIORITIES.map(priority => {
            const p = slaPolicies.find(x => x.priority === priority);
            const first = p?.firstResponseMinutes ?? FALLBACK[priority].first;
            const resolve = p?.resolutionMinutes ?? FALLBACK[priority].resolve;
            const active = p?.active ?? false;
            return (
              <Tr key={priority}>
                <Td>
                  <PriorityLabel priority={priority} />
                  {!p && <span className="ml-2 text-meta text-ink-3">No policy yet</span>}
                </Td>
                <Td>
                  <MinutesInput
                    key={`f-${first}`}
                    minutes={first}
                    label={`First reply target for ${priority}`}
                    disabled={!isAdmin}
                    muted={!active}
                    onCommit={firstResponseMinutes => save.mutate({ priority, firstResponseMinutes, ...(!p && { resolutionMinutes: resolve }) })}
                  />
                </Td>
                <Td>
                  <MinutesInput
                    key={`r-${resolve}`}
                    minutes={resolve}
                    label={`Resolution target for ${priority}`}
                    disabled={!isAdmin}
                    muted={!active}
                    onCommit={resolutionMinutes => save.mutate({ priority, resolutionMinutes, ...(!p && { firstResponseMinutes: first }) })}
                  />
                </Td>
                <Td align="right">
                  <div className="flex justify-end">
                    <Switch
                      label={`${priority} SLA is active`}
                      checked={active}
                      disabled={!isAdmin}
                      onCheckedChange={v => save.mutate({ priority, active: v, ...(!p && { firstResponseMinutes: first, resolutionMinutes: resolve }) })}
                    />
                  </div>
                </Td>
              </Tr>
            );
          })}
        </tbody>
      </Table>
      <p className="mt-3 text-meta text-ink-3">Type a target like 30m, 8h, 2d or 1h 30m. Changes apply to new tickets and to tickets whose priority changes.</p>
    </div>
  );
}

function MinutesInput({
  minutes,
  onCommit,
  disabled,
  label,
  muted,
}: {
  minutes: number;
  onCommit: (m: number) => void;
  disabled?: boolean;
  label: string;
  muted?: boolean;
}) {
  const [draft, setDraft] = useState(duration(minutes));
  const [error, setError] = useState<string | null>(null);

  const commit = () => {
    const parsed = parseDuration(draft);
    if (parsed === null || parsed < 1) {
      setError('Try 30m, 8h or 2d');
      return;
    }
    if (parsed > MAX_MINUTES) {
      setError('Keep it under 90 days');
      return;
    }
    setError(null);
    setDraft(duration(parsed));
    if (parsed !== minutes) onCommit(parsed);
  };

  return (
    <div className="flex flex-col gap-0.5 py-1">
      <Input
        value={draft}
        aria-label={label}
        disabled={disabled}
        invalid={Boolean(error)}
        className={cn('tabular h-8 w-[120px]', muted && 'text-ink-3')}
        onChange={e => setDraft(e.target.value)}
        onFocus={e => e.currentTarget.select()}
        onBlur={commit}
        onKeyDown={e => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') {
            setDraft(duration(minutes));
            setError(null);
          }
        }}
      />
      {error && <span className="text-meta text-danger">{error}</span>}
    </div>
  );
}
