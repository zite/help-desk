import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from 'recharts';
import { shortDate } from '../../lib/format';
import type { Report } from './useReport';

const INK = 'rgb(var(--ink))';
const ACCENT = 'rgb(var(--accent))';
const AXIS = { fill: 'rgb(var(--ink-3))', fontSize: 11 };

/** Days arrive as 'YYYY-MM-DD'; read them as local midnight so the label matches the bucket. */
const dayLabel = (day: string) => shortDate(`${day}T00:00:00`);

const SERIES = [
  { key: 'created', label: 'Created', color: INK },
  { key: 'solved', label: 'Solved', color: ACCENT },
] as const;

function VolumeTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-[132px] rounded-md bg-ink px-3 py-2 text-meta text-paper shadow-pop">
      <div className="mb-1 font-medium">{dayLabel(String(label))}</div>
      {SERIES.map(s => {
        const item = payload.find(p => p.dataKey === s.key);
        return (
          <div key={s.key} className="flex items-center gap-2">
            <span className="h-0.5 w-3 rounded-full" style={{ background: s.key === 'created' ? 'rgb(var(--paper))' : ACCENT }} />
            <span className="flex-1">{s.label}</span>
            <span className="tabular font-semibold">{Number(item?.value ?? 0)}</span>
          </div>
        );
      })}
    </div>
  );
}

export function VolumeChart({ daily }: { daily: Report['daily'] }) {
  const total = daily.reduce((n, d) => n + d.created + d.solved, 0);
  return (
    <div>
      <div className="mb-3 flex items-center gap-4 text-meta text-ink-2" aria-hidden>
        {SERIES.map(s => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded-full" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      <div className="h-[240px]" role="img" aria-label={`Tickets created and solved per day, ${total ? 'see table below' : 'no activity'}`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={daily} margin={{ top: 4, right: 8, bottom: 0, left: -12 }}>
            <CartesianGrid vertical={false} stroke="rgb(var(--line-strong))" strokeDasharray="3 3" />
            <XAxis dataKey="day" tickFormatter={dayLabel} tick={AXIS} tickLine={false} axisLine={false} minTickGap={28} tickMargin={8} />
            <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} width={40} />
            <Tooltip content={<VolumeTooltip />} cursor={{ stroke: 'rgb(var(--line-strong))', strokeWidth: 1 }} isAnimationActive={false} />
            {SERIES.map(s => (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: 'rgb(var(--card))', fill: s.color }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Tickets per day</caption>
        <thead>
          <tr>
            <th>Day</th>
            <th>Created</th>
            <th>Solved</th>
          </tr>
        </thead>
        <tbody>
          {daily.map(d => (
            <tr key={d.day}>
              <td>{dayLabel(d.day)}</td>
              <td>{d.created}</td>
              <td>{d.solved}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
