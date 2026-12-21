import { z } from 'zod/v3';
import { zite } from 'zitejs/db';
import { iso, nullable, num, text } from './util';

const OPEN = `('New','Open','Pending','On hold')`;
const LAST_CONTACT = `MAX(COALESCE(t."lastMessageAt", t."openedAt", t.created_at))`;

export const TIER_VALUES = ['Standard', 'Business', 'Enterprise'] as const;

export const customerListRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  organizationId: z.string().nullable(),
  organizationName: z.string().nullable(),
  tier: z.string().nullable(),
  phone: z.string(),
  title: z.string(),
  location: z.string(),
  notes: z.string(),
  createdAt: z.string(),
  openTickets: z.number(),
  totalTickets: z.number(),
  lastContactedAt: z.string().nullable(),
});

export const organizationListRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  domain: z.string(),
  tier: z.string(),
  notes: z.string(),
  people: z.number(),
  openTickets: z.number(),
  totalTickets: z.number(),
  lastContactedAt: z.string().nullable(),
});

export const csatSummarySchema = z.object({ good: z.number(), bad: z.number() });

export type CustomerListRow = z.infer<typeof customerListRowSchema>;
export type OrganizationListRow = z.infer<typeof organizationListRowSchema>;

const CUSTOMER_SELECT = `
  SELECT c.id, c."name", c."email", c."organizationId", c."phone", c."title", c."location", c."notes", c.created_at,
    o."name" AS "organizationName", o."tier" AS "tier",
    COUNT(t.id) AS "totalTickets",
    COUNT(t.id) FILTER (WHERE t."status" IN ${OPEN}) AS "openTickets",
    ${LAST_CONTACT} AS "lastContactedAt"
  FROM "Customers" c
  LEFT JOIN "Organizations" o ON o.id::text = c."organizationId"
  LEFT JOIN "Tickets" t ON t."customerId" = c.id::text
`;

const ORGANIZATION_SELECT = `
  SELECT o.id, o."name", o."domain", o."tier", o."notes",
    (SELECT COUNT(*) FROM "Customers" p WHERE p."organizationId" = o.id::text) AS "people",
    COUNT(t.id) AS "totalTickets",
    COUNT(t.id) FILTER (WHERE t."status" IN ${OPEN}) AS "openTickets",
    ${LAST_CONTACT} AS "lastContactedAt"
  FROM "Organizations" o
  LEFT JOIN "Customers" c ON c."organizationId" = o.id::text
  LEFT JOIN "Tickets" t ON t."customerId" = c.id::text
`;

export function toCustomerListRow(r: Record<string, unknown>): CustomerListRow {
  return {
    id: String(r.id),
    name: text(r.name) || text(r.email) || 'Unnamed customer',
    email: text(r.email),
    organizationId: nullable(r.organizationId),
    organizationName: nullable(r.organizationName),
    tier: nullable(r.tier),
    phone: text(r.phone),
    title: text(r.title),
    location: text(r.location),
    notes: text(r.notes),
    createdAt: iso(r.created_at) ?? new Date().toISOString(),
    openTickets: num(r.openTickets),
    totalTickets: num(r.totalTickets),
    lastContactedAt: iso(r.lastContactedAt),
  };
}

export function toOrganizationListRow(r: Record<string, unknown>): OrganizationListRow {
  return {
    id: String(r.id),
    name: text(r.name) || 'Unnamed organization',
    domain: text(r.domain),
    tier: text(r.tier) || 'Standard',
    notes: text(r.notes),
    people: num(r.people),
    openTickets: num(r.openTickets),
    totalTickets: num(r.totalTickets),
    lastContactedAt: iso(r.lastContactedAt),
  };
}

export async function queryCustomers(opts: { search?: string; organizationId?: string; id?: string; limit?: number }) {
  const params: unknown[] = [];
  const where: string[] = [];
  const p = (v: unknown) => {
    params.push(v);
    return `$${params.length}`;
  };
  const q = opts.search?.trim();
  if (q) {
    const n = p(`%${q}%`);
    where.push(`(c."name" ILIKE ${n} OR c."email" ILIKE ${n} OR o."name" ILIKE ${n} OR c."location" ILIKE ${n})`);
  }
  if (opts.organizationId) where.push(`c."organizationId" = ${p(opts.organizationId)}`);
  if (opts.id) where.push(`c.id::text = ${p(opts.id)}`);
  const { rows } = await zite.sql({
    query: `${CUSTOMER_SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      GROUP BY c.id, o.id
      ORDER BY ${LAST_CONTACT} DESC NULLS LAST, c."name" ASC
      LIMIT ${Math.min(opts.limit ?? 500, 2000)}`,
    params,
  });
  return rows.map(toCustomerListRow);
}

export async function queryOrganizations(opts: { search?: string; id?: string }) {
  const params: unknown[] = [];
  const where: string[] = [];
  const q = opts.search?.trim();
  if (q) {
    params.push(`%${q}%`);
    where.push(`(o."name" ILIKE $${params.length} OR o."domain" ILIKE $${params.length})`);
  }
  if (opts.id) {
    params.push(opts.id);
    where.push(`o.id::text = $${params.length}`);
  }
  const { rows } = await zite.sql({
    query: `${ORGANIZATION_SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      GROUP BY o.id ORDER BY o."name" ASC LIMIT 500`,
    params,
  });
  return rows.map(toOrganizationListRow);
}

export async function csatFor(scope: { customerId?: string; organizationId?: string }) {
  const params: unknown[] = [];
  let where: string;
  if (scope.customerId) {
    params.push(scope.customerId);
    where = `t."customerId" = $1`;
  } else {
    params.push(scope.organizationId ?? '');
    where = `c."organizationId" = $1`;
  }
  const { rows } = await zite.sql({
    query: `SELECT COUNT(*) FILTER (WHERE t."csatRating" = 'Good') AS "good", COUNT(*) FILTER (WHERE t."csatRating" = 'Bad') AS "bad"
      FROM "Tickets" t LEFT JOIN "Customers" c ON c.id::text = t."customerId" WHERE ${where}`,
    params,
  });
  return { good: num(rows[0]?.good), bad: num(rows[0]?.bad) };
}
