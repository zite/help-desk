import { CaretDown, ChartBar } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
import { inboxLink } from '../../lib/links';
import { useState } from 'react';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { Segmented } from '../../ui/Form';
import { Card, EmptyState, Page, PageBody, PageHeader, Section, Skeleton } from '../../ui/Layout';
import { OptionPicker, type Option } from '../../ui/OptionPicker';
import { useWorkspace } from '../../lib/workspace';
import { AgentLeaderboard, BacklogCard, CardSkeleton, ChannelCard, FeedbackCard, ReportCard, TopTagsCard } from './Breakdowns';
import { KpiStrip, KpiStripSkeleton } from './KpiStrip';
import { useReport, type Report } from './useReport';
import { VolumeChart } from './VolumeChart';

const RangeSegmented = Segmented<'7' | '30' | '90'>;

type Range = '7' | '30' | '90';
const RANGES: { value: Range; label: string }[] = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
];

function FilterPicker({ label, value, options, onChange }: { label: string; value: string; options: Option<string>[]; onChange: (v: string) => void }) {
  const current = options.find(o => o.value === value) ?? options[0];
  return (
    <OptionPicker
      options={options}
      value={value}
      onChange={onChange}
      placeholder={`Filter by ${label.toLowerCase()}…`}
      trigger={
        <Button variant="secondary" size="sm" trailing={<CaretDown size={12} className="text-ink-3" />} aria-label={`${label}: ${current.label}`}>
          {current.icon}
          {current.label}
        </Button>
      }
    />
  );
}

const isEmpty = (r: Report) =>
  r.kpis.created === 0 && r.previousKpis.created === 0 && r.kpis.solved === 0 && r.backlogByStatus.length === 0;

export function ReportsPage() {
  const { teams, agents } = useWorkspace();
  const [range, setRange] = useState<Range>('30');
  const [teamId, setTeamId] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const days = Number(range);
  const q = useReport(days, teamId, assigneeId);
  const filtered = Boolean(teamId || assigneeId);

  const teamOptions: Option<string>[] = [{ value: '', label: 'All teams' }, ...teams.map(t => ({ value: t.id, label: t.name }))];
  const agentOptions: Option<string>[] = [
    { value: '', label: 'All agents' },
    ...agents.map(a => ({ value: a.id, label: a.name, icon: <Avatar name={a.name} size={18} /> })),
  ];

  const controls = (
    <div className="flex flex-wrap items-center gap-2">
      <RangeSegmented value={range} onChange={setRange} options={RANGES} />
      <FilterPicker label="Team" value={teamId} options={teamOptions} onChange={setTeamId} />
      <FilterPicker label="Agent" value={assigneeId} options={agentOptions} onChange={setAssigneeId} />
    </div>
  );

  const report = q.data;

  return (
    <Page>
      <PageHeader
        eyebrow="Reports"
        title="Reports"
        description="How fast the team replies, how much gets solved and how customers feel about it."
        actions={controls}
      />
      <PageBody>
        {q.isError && !report ? (
          <EmptyState
            icon={<ChartBar size={22} weight="duotone" />}
            title="We couldn’t load reports"
            description="Check your connection and try again."
            action={
              <Button variant="secondary" onClick={() => q.refetch()}>
                Try again
              </Button>
            }
          />
        ) : !report ? (
          <ReportsSkeleton />
        ) : isEmpty(report) && !filtered ? (
          <EmptyState
            icon={<ChartBar size={22} weight="duotone" />}
            title="No tickets to report on yet"
            description="Once tickets start coming in, volume, reply times, SLA and CSAT show up here."
            action={
              <Button asChild variant="secondary">
                <Link {...inboxLink('all')}>Go to the inbox</Link>
              </Button>
            }
          />
        ) : (
          <div className="flex flex-col gap-6" aria-busy={q.isFetching}>
            <KpiStrip kpis={report.kpis} previous={report.previousKpis} days={days} />

            <ReportCard title="Ticket volume" meta={`Last ${days} days`}>
              <VolumeChart daily={report.daily} />
            </ReportCard>

            <div className="grid gap-6 lg:grid-cols-2">
              <BacklogCard rows={report.backlogByStatus} />
              <ChannelCard rows={report.byChannel} days={days} />
            </div>

            <Section title="Agents" count={report.agents.length || undefined} description={`Solved and rated in the last ${days} days`}>
              <AgentLeaderboard rows={report.agents} />
            </Section>

            <div className="grid gap-6 lg:grid-cols-2">
              <TopTagsCard rows={report.topTags} days={days} />
              <FeedbackCard rows={report.recentFeedback} />
            </div>
          </div>
        )}
      </PageBody>
    </Page>
  );
}

function ReportsSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <KpiStripSkeleton />
      <Card padded>
        <Skeleton className="mb-5 h-4 w-32" />
        <Skeleton className="h-[240px] w-full" />
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <CardSkeleton />
        <CardSkeleton />
      </div>
      <Card className="overflow-hidden">
        <Skeleton className="h-9 w-full rounded-none" />
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex h-[46px] items-center gap-3 border-t border-line px-4">
            <Skeleton className="h-6 w-6 rounded-full" />
            <Skeleton className="h-3.5" style={{ width: `${18 + ((i * 17) % 14)}%` }} />
            <Skeleton className="ml-auto h-3.5 w-40" />
          </div>
        ))}
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <CardSkeleton rows={6} />
        <CardSkeleton rows={3} />
      </div>
    </div>
  );
}
