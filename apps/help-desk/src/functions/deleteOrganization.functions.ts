import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe } from '../server/agents';
import { num } from '../server/util';

export const deleteOrganization = signedInFn({
  method: 'POST',
  description: 'Delete an organization that has no people',
})
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data: input, context }) => {
    await getMe(context);
    const existing = await zite.organizations.findOne({ id: input.id });
    if (!existing) throw new ZiteError('Organization not found', 'NOT_FOUND');
    const { rows } = await zite.sql({ query: `SELECT COUNT(*) AS n FROM "Customers" c WHERE c."organizationId" = $1`, params: [input.id] });
    if (num(rows[0]?.n) > 0) throw new ZiteError('Move or remove its people before deleting this organization', 'CONFLICT');
    await zite.organizations.delete({ id: input.id });
    return { id: input.id };
  });
