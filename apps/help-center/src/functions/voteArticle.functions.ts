import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';

export const voteArticle = publicFn({
  method: 'POST',
  description: 'Public: record a "Was this helpful?" vote on a published article',
})
  .validator(z.object({ id: z.string().min(1), helpful: z.boolean() }))
  .handler(async ({ data: input }) => {
    const article = await zite.articles.findOne({ id: input.id });
    if (!article || article.status !== 'Published') return { ok: false };
    await zite.articles.update({
      id: input.id,
      record: input.helpful ? { helpfulYes: (article.helpfulYes ?? 0) + 1 } : { helpfulNo: (article.helpfulNo ?? 0) + 1 },
    });
    return { ok: true };
  });
