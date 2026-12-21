import { ZiteError, type User } from 'zitejs/start';

type ZiteRequestContext = { user: Pick<User, 'id' | 'email'> };
import { zite } from 'zitejs/db';
import { loadSettings } from './settings';
import { iso, num, text } from './util';

export type RequestStatus = 'Received' | 'Awaiting our reply' | 'Awaiting your reply' | 'Solved' | 'Closed';

export type RequestRow = {
  id: string;
  number: number;
  subject: string;
  status: RequestStatus;
  openedAt: string | null;
  lastMessageAt: string | null;
};

export type RequestMessage = {
  id: string;
  body: string;
  from: 'Customer' | 'Agent';
  authorName: string;
  sentAt: string | null;
};

export type RequestDetail = RequestRow & {
  messages: RequestMessage[];
  csat: { enabled: boolean; rating: 'Good' | 'Bad' | null; comment: string | null };
};

/** The desk's internal statuses, phrased for the person waiting on them. */
export function customerStatus(status: unknown, awaitingAgent: unknown): RequestStatus {
  switch (text(status)) {
    case 'New':
      return 'Received';
    case 'Pending':
      return 'Awaiting your reply';
    case 'Solved':
      return 'Solved';
    case 'Closed':
      return 'Closed';
    default:
      // Open and On hold both mean the ball is with us, unless the agent replied last.
      return awaitingAgent === false ? 'Awaiting your reply' : 'Awaiting our reply';
  }
}

export function toRequestRow(r: Record<string, unknown>): RequestRow {
  return {
    id: String(r.id),
    number: num(r.number),
    subject: text(r.subject) || 'Untitled request',
    status: customerStatus(r.status, r.awaitingAgent),
    openedAt: iso(r.openedAt) ?? iso(r.created_at),
    lastMessageAt: iso(r.lastMessageAt) ?? iso(r.openedAt) ?? iso(r.created_at),
  };
}

export const REQUEST_COLUMNS = `t.id, t."number", t."subject", t."status", t."awaitingAgent", t."openedAt", t."lastMessageAt", t.created_at, t."csatRating", t."csatComment", t."customerId"`;

function callerEmail(context: ZiteRequestContext) {
  const email = context.user?.email?.trim().toLowerCase();
  if (!email) throw new ZiteError({ code: 'UNAUTHORIZED', message: 'Sign in to continue', userFacingMessage: 'Sign in to continue' });
  return email;
}

/** The caller's Customers row, matched by their sign-in email. Null when they have never written in. */
export async function findCaller(context: ZiteRequestContext) {
  const email = callerEmail(context);
  const { rows } = await zite.sql({
    query: `SELECT id, "name", "email" FROM "Customers" WHERE lower("email") = $1 ORDER BY created_at ASC LIMIT 1`,
    params: [email],
  });
  const row = rows[0];
  return row ? { id: String(row.id), name: text(row.name) || email, email } : null;
}

async function displayName(context: ZiteRequestContext, email: string) {
  const { rows } = await zite.sql({
    query: `SELECT "name", "firstName", "lastName" FROM "ziteUsers" WHERE id::text = $1 LIMIT 1`,
    params: [context.user.id],
  });
  const u = rows[0];
  const full = [text(u?.firstName), text(u?.lastName)].filter(Boolean).join(' ');
  return text(u?.name).trim() || full.trim() || email.split('@')[0];
}

export async function findOrCreateCaller(context: ZiteRequestContext) {
  const existing = await findCaller(context);
  if (existing) return existing;
  const email = callerEmail(context);
  const name = await displayName(context, email);
  const domain = email.split('@')[1] ?? '';
  const { rows: orgs } = domain
    ? await zite.sql({ query: `SELECT id FROM "Organizations" WHERE lower("domain") = $1 LIMIT 1`, params: [domain] })
    : { rows: [] };
  const created = await zite.customers.create({
    record: { name, email, organizationId: orgs[0] ? String(orgs[0].id) : '', phone: null, title: null, location: null, notes: null },
  });
  return { id: created.id, name, email };
}

/** Missing and someone else's look the same, so ticket ids can't be probed. */
export function notFound(): never {
  throw new ZiteError({ code: 'NOT_FOUND', message: 'Request not found', userFacingMessage: 'We couldn’t find that request.' });
}

/** A request the caller owns, or a 404. */
export async function loadOwnedTicket(context: ZiteRequestContext, id: string) {
  const caller = await findCaller(context);
  if (!caller) notFound();
  const { rows } = await zite.sql({
    query: `SELECT ${REQUEST_COLUMNS} FROM "Tickets" t WHERE t.id::text = $1 AND t."customerId" = $2 LIMIT 1`,
    params: [id, caller.id],
  });
  if (!rows[0]) notFound();
  return { caller, ticket: rows[0] };
}

export async function loadRequestDetail(context: ZiteRequestContext, id: string): Promise<RequestDetail> {
  const { ticket } = await loadOwnedTicket(context, id);
  // Customers only ever see the public conversation: never internal notes or timeline events.
  const [{ rows: messages }, settings] = await Promise.all([
    zite.sql({
      query: `SELECT id, "body", "authorType", "authorName", "sentAt", created_at
              FROM "Messages"
              WHERE "ticketId" = $1 AND "kind" = 'Reply' AND "authorType" IN ('Customer', 'Agent')
              ORDER BY COALESCE("sentAt", created_at) ASC`,
      params: [id],
    }),
    loadSettings(),
  ]);
  const rating = text(ticket.csatRating);
  return {
    ...toRequestRow(ticket),
    messages: messages.map(m => ({
      id: String(m.id),
      body: text(m.body),
      from: m.authorType === 'Agent' ? 'Agent' : 'Customer',
      authorName: text(m.authorName) || (m.authorType === 'Agent' ? 'Support' : 'You'),
      sentAt: iso(m.sentAt) ?? iso(m.created_at),
    })),
    csat: {
      enabled: settings.csatEnabled,
      rating: rating === 'Good' || rating === 'Bad' ? rating : null,
      comment: text(ticket.csatComment) || null,
    },
  };
}

export async function slaDueDates(priority: string, from: Date) {
  const { rows } = await zite.sql({
    query: `SELECT "firstResponseMinutes", "resolutionMinutes" FROM "SlaPolicies"
            WHERE "priority" = $1 AND "active" IS NOT FALSE ORDER BY created_at ASC LIMIT 1`,
    params: [priority],
  });
  const p = rows[0];
  const add = (mins: unknown) => (num(mins) > 0 ? new Date(from.getTime() + num(mins) * 60_000).toISOString() : null);
  return { firstResponseDueAt: p ? add(p.firstResponseMinutes) : null, resolutionDueAt: p ? add(p.resolutionMinutes) : null };
}
