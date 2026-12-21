import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe } from '../server/agents';

export const deleteArticle = signedInFn({
  method: 'POST',
  description: 'Delete a knowledge base article',
})
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data: input, context }) => {
    await getMe(context);
    const article = await zite.articles.findOne({ id: input.id, fields: ['id'] });
    if (!article) throw new ZiteError('Article not found', 'NOT_FOUND');
    await zite.articles.delete({ id: input.id });
    return { id: input.id };
  });
