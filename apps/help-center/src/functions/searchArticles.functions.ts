import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { ARTICLE_SUMMARY_COLUMNS, likePattern, toArticleSummary } from '../server/articles';

export const searchArticles = publicFn({
  method: 'GET',
  description: 'Public: search published articles by title, excerpt and body. Title matches rank first. At most 10.',
})
  .validator(z.object({ q: z.string().trim().max(200), limit: z.number().int().min(1).max(10).default(10) }))
  .handler(async ({ data: input }) => {
    if (input.q.length < 2) return { results: [] };
    const { rows } = await zite.sql({
      query: `SELECT ${ARTICLE_SUMMARY_COLUMNS}
              FROM "Articles" a LEFT JOIN "Categories" c ON c.id::text = a."categoryId"
              WHERE a."status" = 'Published'
                AND (a."title" ILIKE $1 OR a."excerpt" ILIKE $1 OR a."body" ILIKE $1)
              ORDER BY (a."title" ILIKE $1) DESC, (a."excerpt" ILIKE $1) DESC, a."views" DESC NULLS LAST
              LIMIT $2`,
      params: [likePattern(input.q), input.limit],
    });
    return { results: rows.map(toArticleSummary) };
  });

export type SearchArticlesOutputType = Awaited<ReturnType<typeof searchArticles>>;
