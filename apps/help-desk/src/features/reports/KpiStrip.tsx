import type { ReactNode } from 'react';
import { duration, plural } from '../../lib/format';
import { cn } from '../../ui/cn';
import { Skeleton } from '../../ui/Layout';
import type { ReportKpis } from './useReport';

/** Which way is better for a metric; `null` means the change is reported without judgement. */
type Polarity = 'up' | 'down' | null;

type Delta = { text: string; tone: 'success' | 'danger' | 'neutral' };

const pct = (v: number | null) => (v == null ? '—' : `${Math.round(v * 100)}%`);

function relativeDelta(cur: number | null, prev: number | null, polarity: Polarity, period: string): Delta | null {
  if (cur == null || prev == null || prev === 0) return null;
  const change = Math.round(((cur - prev) / prev) * 100);
  return describe(change, `${Math.abs(change)}%`, polarity, period);
}

function pointsDelta(cur: number | null, prev: number | null, polarity: Polarity, period: string): Delta | null {
  if (cur == null || prev == null) return null;
  const change = Math.round((cur - prev) * 100);
  return describe(change, `${Math.abs(change)} pts`, polarity, period);
}

function describe(change: number, amount: string, polarity: Polarity, period: string): Delta {
  if (change === 0) return { text: `No change vs ${period}`, tone: 'neutral' };
  const up = change > 0;
  const tone = polarity == null ? 'neutral' : (polarity === 'up') === up ? 'success' : 'danger';
  return { text: `${up ? '↑' : '↓'} ${amount} vs ${period}`, tone };
}

function Cell({ label, value, sub, delta }: { label: string; value: ReactNode; sub?: ReactNode; delta: Delta | null }) {
  return (
    <div className="flex min-w-0 flex-col bg-card px-5 py-4">
      <div className="truncate text-micro font-semibold uppercase text-ink-3">{label}</div>
      <div className="tabular mt-2 truncate font-display text-display text-ink">{value}</div>
      <div className="mt-1 h-[18px] truncate text-meta text-ink-3">{sub ?? ' '}</div>
      <div
        className={cn(
          'h-[18px] truncate text-meta font-medium',
          delta?.tone === 'success' && 'text-success',
          delta?.tone === 'danger' && 'text-danger',
          (!delta || delta.tone === 'neutral') && 'text-ink-3',
        )}
      >
        {delta?.text ?? ' '}
      </div>
    </div>
  );
}

const GRID = 'grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line shadow-hairline md:grid-cols-3 xl:grid-cols-6';

export function KpiStrip({ kpis, previous, days }: { kpis: ReportKpis; previous: ReportKpis; days: number }) {
  const period = `prior ${days} days`;
  return (
    <div className={GRID}>
      <Cell label="Tickets created" value={kpis.created.toLocaleString()} delta={relativeDelta(kpis.created, previous.created, null, period)} />
      <Cell label="Solved" value={kpis.solved.toLocaleString()} delta={relativeDelta(kpis.solved, previous.solved, 'up', period)} />
      <Cell
        label="First reply (median)"
        value={duration(kpis.medianFirstReplyMins)}
        sub={kpis.p90FirstReplyMins != null ? `p90 ${duration(kpis.p90FirstReplyMins)}` : undefined}
        delta={relativeDelta(kpis.medianFirstReplyMins, previous.medianFirstReplyMins, 'down', period)}
      />
      <Cell
        label="Resolution (median)"
        value={duration(kpis.medianResolutionMins)}
        delta={relativeDelta(kpis.medianResolutionMins, previous.medianResolutionMins, 'down', period)}
      />
      <Cell label="SLA met" value={pct(kpis.slaAttainment)} sub="First reply targets" delta={pointsDelta(kpis.slaAttainment, previous.slaAttainment, 'up', period)} />
      <Cell
        label="CSAT"
        value={pct(kpis.csat)}
        sub={
          kpis.csatResponses > 0
            ? `${plural(kpis.csatResponses, 'rating')}${kpis.csatResponseRate != null ? ` · ${pct(kpis.csatResponseRate)} replied` : ''}`
            : 'No ratings yet'
        }
        delta={pointsDelta(kpis.csat, previous.csat, 'up', period)}
      />
    </div>
  );
}

export function KpiStripSkeleton() {
  return (
    <div className={GRID}>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex flex-col gap-2 bg-card px-5 py-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-1 h-[34px] w-20" />
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-28" />
        </div>
      ))}
    </div>
  );
}
