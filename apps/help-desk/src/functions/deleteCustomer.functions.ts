import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe } from '../server/agents';
import { num } from '../server/util';

export const deleteCustomer = signedInFn({
  method: 'POST',
  description: 'Delete a customer who has no tickets',
})
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data: input, context }) => {
    await getMe(context);
    const existing = await zite.customers.findOne({ id: input.id });
    if (!existing) throw new ZiteError('Customer not found', 'NOT_FOUND');
    const { rows } = await zite.sql({ query: `SELECT COUNT(*) AS n FROM "Tickets" t WHERE t."customerId" = $1`, params: [input.id] });
    if (num(rows[0]?.n) > 0) throw new ZiteError('This customer has tickets, so they can’t be deleted', 'CONFLICT');
    await zite.customers.delete({ id: input.id });
    return { id: input.id };
  });
