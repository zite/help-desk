import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { assertAdmin } from '../server/agents';

export const reorderViews = signedInFn({
  method: 'POST',
  description: 'Set the order saved views appear in under Queues',
})
  .validator(z.object({ ids: z.array(z.string().min(1)).min(1).max(200) }))
  .handler(async ({ data: input, context }) => {
    await assertAdmin(context);
    const { records } = await zite.views.findAll({ limit: 500, fields: ['id', 'position'] });
    const current = new Map(records.map(r => [r.id, r.position]));
    const changes = input.ids.map((id, i) => ({ id, position: i + 1 })).filter(c => current.has(c.id) && current.get(c.id) !== c.position);
    for (let i = 0; i < changes.length; i += 10) {
      await Promise.all(changes.slice(i, i + 10).map(c => zite.views.update({ id: c.id, record: { position: c.position } })));
    }
    return { success: true };
  });
