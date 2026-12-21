import { ArrowDown, ArrowUp, Quotes, ThumbsDown, ThumbsUp } from '@phosphor-icons/react';
import { useMemo, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { inboxLink } from '../../lib/links';
import { ChannelIcon, StatusGlyph, ticketRef } from '../../glyphs';
import { OPEN_STATUSES } from '../../lib/constants';
import { duration, timeAgo } from '../../lib/format';
import { useWorkspace } from '../../lib/workspace';
import { Avatar } from '../../ui/Avatar';
import { Badge, TagChip } from '../../ui/Chip';
import { Card, Skeleton, Table, TableHead, Td, Th, Tr } from '../../ui/Layout';
import type { Report } from './useReport';

export function ReportCard({ title, meta, children, className }: { title: string; meta?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Card padded className={className}>
      <div className="mb-4 flex min-h-6 items-baseline gap-2">
        <h2 className="text-title font-semibold text-ink">{title}</h2>
        {meta && <span className="tabular text-ui text-ink-3">{meta}</span>}
      </div>
      {children}
    </Card>
  );
}

function BarRow({ icon, label, count, share, trailing }: { icon: ReactNode; label: string; count: number; share: number; trailing?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2 text-ui text-ink">
        {icon}
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <span className="tabular font-medium">{count.toLocaleString()}</span>
        {trailing && <span className="tabular w-10 text-right text-meta text-ink-3">{trailing}</span>}
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-sunken">
        <div className="h-full rounded-full bg-ink-3 transition-[width] duration-200" style={{ width: `${Math.max(share > 0 ? 2 : 0, share * 100)}%` }} />
      </div>
    </div>
  );
}

const Quiet = ({ children }: { children: ReactNode }) => <p className="py-6 text-center text-ui text-ink-3">{children}</p>;

export function BacklogCard({ rows }: { rows: Report['backlogByStatus'] }) {
  const byStatus = new Map(rows.map(r => [r.status, r.count]));
  const total = rows.reduce((n, r) => n + r.count, 0);
  const max = Math.max(1, ...rows.map(r => r.count));
  return (
    <ReportCard title="Backlog by status" meta={`${total.toLocaleString()} open now`}>
      {total === 0 ? (
        <Quiet>Nothing open. You’re all caught up.</Quiet>
      ) : (
        <div className="flex flex-col gap-3.5">
          {OPEN_STATUSES.map(s => (
            <BarRow key={s} icon={<StatusGlyph status={s} />} label={s} count={byStatus.get(s) ?? 0} share={(byStatus.get(s) ?? 0) / max} />
          ))}
        </div>
      )}
    </ReportCard>
  );
}

export function ChannelCard({ rows, days }: { rows: Report['byChannel']; days: number }) {
  const total = rows.reduce((n, r) => n + r.count, 0);
  return (
    <ReportCard title="Tickets by channel" meta={`Last ${days} days`}>
      {total === 0 ? (
        <Quiet>No tickets came in during this period.</Quiet>
      ) : (
        <div className="flex flex-col gap-3.5">
          {rows.map(r => (
            <BarRow
              key={r.channel}
              icon={<ChannelIcon channel={r.channel} />}
              label={r.channel}
              count={r.count}
              share={r.count / total}
              trailing={`${Math.round((r.count / total) * 100)}%`}
            />
          ))}
        </div>
      )}
    </ReportCard>
  );
}

export function AgentLeaderboard({ rows }: { rows: Report['agents'] }) {
  const { agentById } = useWorkspace();
  const [desc, setDesc] = useState(true);
  const sorted = useMemo(() => [...rows].sort((a, b) => (desc ? b.solved - a.solved : a.solved - b.solved) || b.openNow - a.openNow), [rows, desc]);
  const SortIcon = desc ? ArrowDown : ArrowUp;
  return (
    <Table>
      <TableHead>
        <Th>Agent</Th>
        <Th align="right">Open now</Th>
        <Th align="right">
          <button
            type="button"
            onClick={() => setDesc(d => !d)}
            aria-label={`Sort by solved, ${desc ? 'fewest' : 'most'} first`}
            className="inline-flex items-center gap-1 uppercase text-ink-2 hover:text-ink"
          >
            Solved
            <SortIcon size={11} weight="bold" />
          </button>
        </Th>
        <Th align="right">First reply (median)</Th>
        <Th align="right">CSAT</Th>
      </TableHead>
      <tbody>
        {sorted.length === 0 && (
          <tr>
            <td colSpan={5} className="px-4 py-8 text-center text-ui text-ink-3">
              No agent activity for these filters.
            </td>
          </tr>
        )}
        {sorted.map(r => {
          const name = agentById.get(r.agentId)?.name ?? 'Former agent';
          return (
            <Tr key={r.agentId}>
              <Td>
                <span className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={name} size={24} />
                  <span className="truncate font-medium">{name}</span>
                </span>
              </Td>
              <Td align="right">{r.openNow}</Td>
              <Td align="right" className="font-medium">
                {r.solved}
              </Td>
              <Td align="right">{duration(r.medianFirstReplyMins)}</Td>
              <Td align="right">
                {r.csat == null ? (
                  <span className="text-ink-3">—</span>
                ) : (
                  <>
                    {Math.round(r.csat * 100)}%<span className="ml-1.5 text-meta text-ink-3">({r.csatResponses})</span>
                  </>
                )}
              </Td>
            </Tr>
          );
        })}
      </tbody>
    </Table>
  );
}

export function TopTagsCard({ rows, days }: { rows: Report['topTags']; days: number }) {
  const { tagByName } = useWorkspace();
  const max = Math.max(1, ...rows.map(r => r.count));
  return (
    <ReportCard title="Top tags" meta={`Last ${days} days`}>
      {rows.length === 0 ? (
        <Quiet>No tagged tickets in this period.</Quiet>
      ) : (
        <div className="flex flex-col gap-3">
          {rows.map(r => (
            <div key={r.tag} className="grid grid-cols-[minmax(0,140px)_minmax(0,1fr)_40px] items-center gap-3">
              <span className="min-w-0">
                <TagChip name={r.tag} color={tagByName.get(r.tag)?.color} />
              </span>
              <div className="h-1.5 overflow-hidden rounded-full bg-sunken">
                <div className="h-full rounded-full bg-ink-3" style={{ width: `${(r.count / max) * 100}%` }} />
              </div>
              <span className="tabular text-right text-ui font-medium text-ink">{r.count}</span>
            </div>
          ))}
        </div>
      )}
    </ReportCard>
  );
}

export function FeedbackCard({ rows }: { rows: Report['recentFeedback'] }) {
  return (
    <ReportCard title="Recent feedback">
      {rows.length === 0 ? (
        <Quiet>Comments customers leave with their rating show up here.</Quiet>
      ) : (
        <ul className="-my-3 divide-y divide-line">
          {rows.map(r => (
            <li key={r.ticketId} className="flex flex-col gap-1.5 py-3">
              <div className="flex items-center gap-2">
                <Badge tone={r.rating === 'Good' ? 'success' : 'danger'} icon={r.rating === 'Good' ? <ThumbsUp size={12} /> : <ThumbsDown size={12} />}>
                  {r.rating}
                </Badge>
                <span className="min-w-0 flex-1 truncate text-ui font-medium text-ink">{r.customerName}</span>
                <span className="shrink-0 text-meta text-ink-3">{timeAgo(r.at)}</span>
              </div>
              <p className="flex gap-1.5 text-body text-ink-2">
                <Quotes size={14} weight="fill" className="mt-1 shrink-0 text-ink-3" />
                <span className="line-clamp-3">{r.comment}</span>
              </p>
              <Link {...inboxLink('all', r.ticketId)} className="flex min-w-0 items-center gap-1.5 text-meta text-ink-3 hover:text-ink">
                <span className="font-mono text-[12.5px]">{ticketRef(r.number)}</span>
                <span className="truncate">{r.subject}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </ReportCard>
  );
}

export function CardSkeleton({ rows = 4, className }: { rows?: number; className?: string }) {
  return (
    <Card padded className={className}>
      <Skeleton className="mb-5 h-4 w-36" />
      <div className="flex flex-col gap-4">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="h-3.5" style={{ width: `${35 + ((i * 29) % 40)}%` }} />
            <Skeleton className="h-1.5 w-full" />
          </div>
        ))}
      </div>
    </Card>
  );
}
