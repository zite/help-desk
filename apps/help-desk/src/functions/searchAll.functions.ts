import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { ticketRowSchema } from '../server/schemas';
import { TICKET_SELECT, toTicketRow } from '../server/tickets';
import { nullable, text } from '../server/util';

export const searchAll = signedInFn({
  method: 'GET',
  description: 'Search tickets, customers, organizations and articles for the command palette',
})
  .validator(z.object({ q: z.string().trim().min(1).max(200) }))
  .handler(async ({ data: input }) => {
    const like = `%${input.q}%`;
    const asNumber = Number(input.q.replace(/^#/, '')) - 1000;
    const byNumber = Number.isInteger(asNumber) && asNumber > 0;
    const [tickets, customers, orgs, articles] = await Promise.all([
      zite.sql({
        query: `${TICKET_SELECT} WHERE t."subject" ILIKE $1 OR t."preview" ILIKE $1 OR c."name" ILIKE $1 OR c."email" ILIKE $1 ${byNumber ? 'OR t."number" = $2' : ''}
          ORDER BY COALESCE(t."lastMessageAt", t."openedAt", t.created_at) DESC LIMIT 8`,
        params: byNumber ? [like, asNumber] : [like],
      }),
      zite.sql({
        query: `SELECT c.id, c."name", c."email", o."name" AS "organizationName" FROM "Customers" c
          LEFT JOIN "Organizations" o ON o.id::text = c."organizationId"
          WHERE c."name" ILIKE $1 OR c."email" ILIKE $1 ORDER BY c."name" ASC LIMIT 6`,
        params: [like],
      }),
      zite.sql({ query: `SELECT id, "name", "domain" FROM "Organizations" WHERE "name" ILIKE $1 OR "domain" ILIKE $1 ORDER BY "name" LIMIT 4`, params: [like] }),
      zite.sql({ query: `SELECT id, "title", "status" FROM "Articles" WHERE "title" ILIKE $1 OR "body" ILIKE $1 ORDER BY "title" LIMIT 5`, params: [like] }),
    ]);
    return {
      tickets: tickets.rows.map(toTicketRow),
      customers: customers.rows.map(r => ({ id: String(r.id), name: text(r.name) || text(r.email), email: text(r.email), organizationName: nullable(r.organizationName) })),
      organizations: orgs.rows.map(r => ({ id: String(r.id), name: text(r.name), domain: text(r.domain) })),
      articles: articles.rows.map(r => ({ id: String(r.id), title: text(r.title), status: text(r.status) || 'Draft' })),
    };
  });
