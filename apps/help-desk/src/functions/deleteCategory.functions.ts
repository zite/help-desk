import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe } from '../server/agents';

export const deleteCategory = signedInFn({
  method: 'POST',
  description: 'Delete an empty knowledge base category',
})
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data: input, context }) => {
    await getMe(context);
    const category = await zite.categories.findOne({ id: input.id, fields: ['id'] });
    if (!category) throw new ZiteError('Category not found', 'NOT_FOUND');
    const { rows } = await zite.sql({ query: `SELECT COUNT(*) AS "n" FROM "Articles" WHERE "categoryId" = $1`, params: [input.id] });
    const n = Number(rows[0]?.n ?? 0);
    if (n > 0) {
      throw new ZiteError(`This category still has ${n} article${n === 1 ? '' : 's'}. Move or delete them first.`, 'CONFLICT');
    }
    await zite.categories.delete({ id: input.id });
    return { id: input.id };
  });
