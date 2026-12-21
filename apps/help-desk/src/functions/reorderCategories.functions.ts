import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe } from '../server/agents';

export const reorderCategories = signedInFn({
  method: 'POST',
  description: 'Put knowledge base categories in the given order',
})
  .validator(z.object({ ids: z.array(z.string().min(1)).max(200) }))
  .handler(async ({ data: input, context }) => {
    await getMe(context);
    const { records } = await zite.categories.findAll({ filters: { id: { in: input.ids } }, fields: ['id', 'position'], limit: 2000 });
    const current = new Map(records.map(r => [r.id, r.position ?? null]));
    await Promise.all(
      input.ids.map((id, position) => (current.has(id) && current.get(id) !== position ? zite.categories.update({ id, record: { position } }) : null)),
    );
    return { ids: input.ids };
  });
