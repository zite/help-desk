import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { buildReport } from '../server/reports';

const kpis = z.object({
  created: z.number(),
  solved: z.number(),
  medianFirstReplyMins: z.number().nullable(),
  p90FirstReplyMins: z.number().nullable(),
  medianResolutionMins: z.number().nullable(),
  slaAttainment: z.number().nullable(),
  csat: z.number().nullable(),
  csatResponses: z.number(),
  csatResponseRate: z.number().nullable(),
});

export const getReport = signedInFn({
  method: 'GET',
  description: 'Support reports for a date range: volume, reply and resolution times, SLA, CSAT, backlog, channels, tags and per-agent numbers',
})
  .validator(z.object({
    days: z.number().int().min(1).max(365),
    teamId: z.string().optional(),
    assigneeId: z.string().optional(),
  }))
  .handler(async ({ data: input }) =>
    buildReport({ days: input.days, teamId: input.teamId ?? '', assigneeId: input.assigneeId ?? '' }));

export type GetReportOutputType = Awaited<ReturnType<typeof getReport>>;
