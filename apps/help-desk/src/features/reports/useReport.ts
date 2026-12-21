import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getReport, type GetReportOutputType } from '../../functions/getReport.functions';

export type Report = GetReportOutputType;
export type ReportKpis = Report['kpis'];

export const reportKeys = {
  all: ['reports'] as const,
  report: (days: number, teamId: string, assigneeId: string) => ['reports', days, teamId, assigneeId] as const,
};

export function useReport(days: number, teamId: string, assigneeId: string) {
  return useQuery({
    queryKey: reportKeys.report(days, teamId, assigneeId),
    queryFn: () => getReport({ data: { days, teamId: teamId || undefined, assigneeId: assigneeId || undefined } }),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}
