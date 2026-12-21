import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { getMe } from '../server/agents';
import { articleSchema, loadArticle } from '../server/kb';

export const getArticle = signedInFn({
  method: 'POST',
  description: 'One knowledge base article, with its markdown body',
})
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data: input, context }) => {
    await getMe(context);
    const article = await loadArticle(input.id);
    if (!article) throw new ZiteError('Article not found', 'NOT_FOUND');
    return { article };
  });

export type GetArticleOutputType = Awaited<ReturnType<typeof getArticle>>;
