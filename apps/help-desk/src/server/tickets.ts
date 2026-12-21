import { zite } from 'zitejs/db';
import type { TicketRow } from './schemas';
import { iso, nullable, num, parseTags, text } from './util';

const OPEN = `('New','Open','Pending','On hold')`;
const NOT_SNOOZED = `("snoozedUntil" IS NULL OR "snoozedUntil" <= NOW())`;

/** Every list reads the same columns, so rows look the same wherever they appear. */
export const TICKET_SELECT = `
  SELECT t.id, t."number", t."subject", t."status", t."priority", t."channel",
    t."customerId", t."assigneeId", t."teamId", t."tags", t."preview",
    COALESCE(t."openedAt", t.created_at) AS created_at, t."lastMessageAt", t."lastCustomerMessageAt", t."firstResponseAt",
    t."firstResponseDueAt", t."resolutionDueAt", t."solvedAt", t."snoozedUntil",
    t."awaitingAgent", t."csatRating",
    c."name" AS "customerName", c."email" AS "customerEmail", c."organizationId" AS "organizationId",
    o."name" AS "organizationName", o."tier" AS "tier"
  FROM "Tickets" t
  LEFT JOIN "Customers" c ON c.id::text = t."customerId"
  LEFT JOIN "Organizations" o ON o.id::text = c."organizationId"
`;

export function toTicketRow(r: Record<string, unknown>): TicketRow {
  return {
    id: String(r.id),
    number: num(r.number),
    subject: text(r.subject) || '(no subject)',
    status: text(r.status) || 'New',
    priority: text(r.priority) || 'Normal',
    channel: text(r.channel) || 'Email',
    customerId: nullable(r.customerId),
    customerName: text(r.customerName) || text(r.customerEmail) || 'Unknown customer',
    customerEmail: text(r.customerEmail),
    organizationId: nullable(r.organizationId),
    organizationName: nullable(r.organizationName),
    tier: nullable(r.tier),
    assigneeId: nullable(r.assigneeId),
    teamId: nullable(r.teamId),
    tags: parseTags(r.tags),
    preview: text(r.preview),
    createdAt: iso(r.created_at) ?? new Date().toISOString(),
    lastMessageAt: iso(r.lastMessageAt),
    lastCustomerMessageAt: iso(r.lastCustomerMessageAt),
    firstResponseAt: iso(r.firstResponseAt),
    firstResponseDueAt: iso(r.firstResponseDueAt),
    resolutionDueAt: iso(r.resolutionDueAt),
    solvedAt: iso(r.solvedAt),
    snoozedUntil: iso(r.snoozedUntil),
    awaitingAgent: r.awaitingAgent === true,
    csatRating: nullable(r.csatRating),
  };
}

export type QueueFilters = {
  statuses?: string[];
  priorities?: string[];
  assigneeIds?: string[];
  teamIds?: string[];
  tags?: string[];
  channels?: string[];
};

/**
 * The WHERE clause for a queue, built from a closed set of fragments with every
 * runtime value bound as a parameter.
 */
export function queueWhere(queue: string, meId: string, viewFilters: QueueFilters | null, params: unknown[]): string {
  const p = (v: unknown) => {
    params.push(v);
    return `$${params.length}`;
  };
  switch (queue) {
    case 'mine':
      return `t."assigneeId" = ${p(meId)} AND t."status" IN ${OPEN} AND ${NOT_SNOOZED}`;
    case 'unassigned':
      return `COALESCE(t."assigneeId", '') = '' AND t."status" IN ('New','Open') AND ${NOT_SNOOZED}`;
    case 'open':
      return `t."status" IN ${OPEN} AND ${NOT_SNOOZED}`;
    case 'risk':
      return `t."status" IN ('New','Open','On hold') AND (
        (t."firstResponseAt" IS NULL AND t."firstResponseDueAt" < NOW() + INTERVAL '60 minutes')
        OR t."resolutionDueAt" < NOW() + INTERVAL '60 minutes')`;
    case 'pending':
      return `t."status" = 'Pending' AND ${NOT_SNOOZED}`;
    case 'snoozed':
      return `t."snoozedUntil" > NOW() AND t."status" IN ${OPEN}`;
    case 'solved':
      return `t."status" IN ('Solved','Closed')`;
    case 'all':
      return 'TRUE';
  }
  if (queue.startsWith('team-')) {
    return `t."teamId" = ${p(queue.slice(5))} AND t."status" IN ${OPEN} AND ${NOT_SNOOZED}`;
  }
  if (queue.startsWith('view-') && viewFilters) {
    const parts: string[] = [];
    const f = viewFilters;
    if (f.statuses?.length) parts.push(`t."status" = ANY(${p(f.statuses)}::text[])`);
    else parts.push(`t."status" IN ${OPEN}`);
    if (f.priorities?.length) parts.push(`t."priority" = ANY(${p(f.priorities)}::text[])`);
    if (f.channels?.length) parts.push(`t."channel" = ANY(${p(f.channels)}::text[])`);
    if (f.teamIds?.length) parts.push(`t."teamId" = ANY(${p(f.teamIds)}::text[])`);
    if (f.assigneeIds?.length) {
      const ids = f.assigneeIds.map(a => (a === 'me' ? meId : a)).filter(a => a !== 'none');
      const none = f.assigneeIds.includes('none');
      const any = ids.length ? `t."assigneeId" = ANY(${p(ids)}::text[])` : 'FALSE';
      parts.push(none ? `(${any} OR COALESCE(t."assigneeId", '') = '')` : any);
    }
    if (f.tags?.length) parts.push(`string_to_array(COALESCE(t."tags", ''), ',') && ${p(f.tags)}::text[]`);
    return parts.join(' AND ');
  }
  return 'FALSE';
}

export async function queueCounts(meId: string) {
  const params: unknown[] = [];
  const queues = ['mine', 'unassigned', 'open', 'risk', 'pending', 'snoozed'] as const;
  const selects = queues.map(q => `COUNT(*) FILTER (WHERE ${queueWhere(q, meId, null, params)}) AS "${q}"`);
  const { rows } = await zite.sql({ query: `SELECT ${selects.join(', ')} FROM "Tickets" t`, params });
  const { rows: teamRows } = await zite.sql({
    query: `SELECT t."teamId" AS "teamId", COUNT(*) AS n FROM "Tickets" t
      WHERE COALESCE(t."teamId", '') <> '' AND t."status" IN ${OPEN} AND ${NOT_SNOOZED}
      GROUP BY t."teamId"`,
  });
  const r = rows[0] ?? {};
  const counts: Record<string, number> = {};
  for (const q of queues) counts[q] = num(r[q]);
  for (const t of teamRows) counts[`team-${String(t.teamId)}`] = num(t.n);
  return counts;
}

export async function loadTicketRow(id: string) {
  const { rows } = await zite.sql({ query: `${TICKET_SELECT} WHERE t.id::text = $1`, params: [id] });
  return rows[0] ? toTicketRow(rows[0]) : null;
}

/** SLA targets for a priority from the active policy, measured from creation. */
export async function slaDueDates(priority: string, createdAt: Date) {
  const { records } = await zite.slaPolicies.findAll({ filters: { priority }, limit: 10 });
  const policy = records.find(p => p.active !== false);
  if (!policy) return { firstResponseDueAt: null, resolutionDueAt: null };
  const add = (mins: number | undefined) => (mins ? new Date(createdAt.getTime() + mins * 60_000).toISOString() : null);
  return { firstResponseDueAt: add(policy.firstResponseMinutes), resolutionDueAt: add(policy.resolutionMinutes) };
}

/** Timeline entry for a change, e.g. "Ana set priority to Urgent". */
export async function logEvent(ticketId: string, actor: { id: string; name: string }, body: string) {
  await zite.messages.create({
    record: {
      ticketId,
      body,
      kind: 'Event',
      authorType: 'System',
      authorId: actor.id,
      authorName: actor.name,
      sentAt: new Date().toISOString(),
    },
  });
}
