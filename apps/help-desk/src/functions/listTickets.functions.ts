import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe } from '../server/agents';
import { ticketRowSchema } from '../server/schemas';
import { queueWhere, TICKET_SELECT, toTicketRow, type QueueFilters } from '../server/tickets';

const SORTS = {
  // Oldest waiting first is how a queue gets cleared fairly.
  waiting: `t."awaitingAgent" DESC NULLS LAST, COALESCE(t."lastCustomerMessageAt", t."openedAt", t.created_at) ASC`,
  recent: `COALESCE(t."lastMessageAt", t."openedAt", t.created_at) DESC`,
  priority: `CASE t."priority" WHEN 'Urgent' THEN 0 WHEN 'High' THEN 1 WHEN 'Normal' THEN 2 ELSE 3 END ASC, COALESCE(t."lastMessageAt", t."openedAt", t.created_at) DESC`,
  sla: `LEAST(CASE WHEN t."firstResponseAt" IS NULL THEN t."firstResponseDueAt" END, t."resolutionDueAt") ASC NULLS LAST, COALESCE(t."openedAt", t.created_at) ASC`,
  created: `COALESCE(t."openedAt", t.created_at) DESC`,
} as const;

export const listTickets = signedInFn({
  method: 'POST',
  description: 'List the tickets in a queue (built-in, team or saved view), optionally searched and sorted',
})
  .validator(z.object({
    queue: z.string().min(1).max(80),
    search: z.string().max(200).optional(),
    sort: z.enum(['waiting', 'recent', 'priority', 'sla', 'created']).optional(),
    customerId: z.string().optional(),
    organizationId: z.string().optional(),
  }))
  .handler(async ({ data: input, context }) => {
    const me = await getMe(context);
    let filters: QueueFilters | null = null;
    if (input.queue.startsWith('view-')) {
      const view = await zite.views.findOne({ id: input.queue.slice(5) });
      try {
        filters = view?.filters ? (JSON.parse(view.filters) as QueueFilters) : {};
      } catch {
        filters = {};
      }
    }

    const params: unknown[] = [];
    const where = [queueWhere(input.queue, me.id, filters, params)];
    const q = input.search?.trim();
    if (q) {
      params.push(`%${q}%`);
      const n = `$${params.length}`;
      const asNumber = Number(q.replace(/^#/, '')) - 1000;
      const numberClause = Number.isInteger(asNumber) && asNumber > 0 ? ` OR t."number" = ${asNumber}` : '';
      where.push(`(t."subject" ILIKE ${n} OR t."preview" ILIKE ${n} OR c."name" ILIKE ${n} OR c."email" ILIKE ${n} OR o."name" ILIKE ${n} OR t."tags" ILIKE ${n}${numberClause})`);
    }
    if (input.customerId) {
      params.push(input.customerId);
      where.push(`t."customerId" = $${params.length}`);
    }
    if (input.organizationId) {
      params.push(input.organizationId);
      where.push(`c."organizationId" = $${params.length}`);
    }

    const sort = SORTS[input.sort ?? (input.queue === 'solved' || input.queue === 'all' ? 'recent' : 'waiting')];
    const { rows, truncated } = await zite.sql({
      query: `${TICKET_SELECT} WHERE ${where.join(' AND ')} ORDER BY ${sort} LIMIT 500`,
      params,
    });
    return { tickets: rows.map(toTicketRow), truncated: Boolean(truncated) || rows.length >= 500 };
  });

export type ListTicketsOutputType = Awaited<ReturnType<typeof listTickets>>;
