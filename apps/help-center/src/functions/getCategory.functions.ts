import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { ARTICLE_SUMMARY_COLUMNS, toArticleSummary, toCategorySummary } from '../server/articles';

export const getCategory = publicFn({
  method: 'GET',
  description: 'Public: one category by slug with its published articles. category is null when the slug is unknown.',
})
  .validator(z.object({ slug: z.string().trim().min(1).max(200) }))
  .handler(async ({ data: input }) => {
    const { rows } = await zite.sql({
      query: `SELECT c.id, c."name", c."slug", c."description", c."icon" FROM "Categories" c WHERE c."slug" = $1 OR c.id::text = $1 LIMIT 1`,
      params: [input.slug],
    });
    if (!rows[0]) return { category: null, articles: [] };
    const { rows: articles } = await zite.sql({
      query: `SELECT ${ARTICLE_SUMMARY_COLUMNS}
              FROM "Articles" a LEFT JOIN "Categories" c ON c.id::text = a."categoryId"
              WHERE a."categoryId" = $1 AND a."status" = 'Published'
              ORDER BY a."views" DESC NULLS LAST, a."title" ASC`,
      params: [String(rows[0].id)],
    });
    return {
      category: toCategorySummary({ ...rows[0], articleCount: articles.length }),
      articles: articles.map(toArticleSummary),
    };
  });

export type GetCategoryOutputType = Awaited<ReturnType<typeof getCategory>>;
