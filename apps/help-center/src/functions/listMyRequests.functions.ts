import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { z } from 'zod/v3';
import { findCaller, REQUEST_COLUMNS, toRequestRow } from '../server/requests';

export const listMyRequests = signedInFn({
  method: 'GET',
  description: 'The signed-in customer’s requests, most recently active first',
})
  .validator(z.object({}).default({}))
  .handler(async ({ context }) => {
    const caller = await findCaller(context);
    if (!caller) return { requests: [] };
    const { rows } = await zite.sql({
      query: `SELECT ${REQUEST_COLUMNS} FROM "Tickets" t
              WHERE t."customerId" = $1
              ORDER BY COALESCE(t."lastMessageAt", t.created_at) DESC
              LIMIT 500`,
      params: [caller.id],
    });
    return { requests: rows.map(toRequestRow) };
  });

export type ListMyRequestsOutputType = Awaited<ReturnType<typeof listMyRequests>>;
