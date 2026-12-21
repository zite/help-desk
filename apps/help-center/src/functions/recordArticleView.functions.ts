import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';

export const recordArticleView = publicFn({
  method: 'POST',
  description: 'Public: count one view of a published article',
})
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data: input }) => {
    const article = await zite.articles.findOne({ id: input.id });
    if (!article || article.status !== 'Published') return { ok: false };
    await zite.articles.update({ id: input.id, record: { views: (article.views ?? 0) + 1 } });
    return { ok: true };
  });
