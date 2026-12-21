import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { nullable, text } from '../server/util';

export const searchCustomers = signedInFn({
  method: 'GET',
  description: 'Find customers by name or email, for pickers',
})
  .validator(z.object({ q: z.string().max(200).default('') }))
  .handler(async ({ data: input }) => {
    const q = input.q.trim();
    const { rows } = await zite.sql({
      query: `SELECT c.id, c."name", c."email", o."name" AS "organizationName" FROM "Customers" c
        LEFT JOIN "Organizations" o ON o.id::text = c."organizationId"
        ${q ? 'WHERE c."name" ILIKE $1 OR c."email" ILIKE $1 OR o."name" ILIKE $1' : ''}
        ORDER BY c."name" ASC LIMIT 20`,
      params: q ? [`%${q}%`] : [],
    });
    return {
      customers: rows.map(r => ({ id: String(r.id), name: text(r.name) || text(r.email), email: text(r.email), organizationName: nullable(r.organizationName) })),
    };
  });
