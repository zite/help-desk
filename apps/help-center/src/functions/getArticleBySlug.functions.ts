import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { ARTICLE_SUMMARY_COLUMNS, toArticleSummary } from '../server/articles';
import { text } from '../server/util';

export const getArticleBySlug = publicFn({
  method: 'GET',
  description: 'Public: a published article by slug, with related articles from the same category. article is null when unknown or unpublished.',
})
  .validator(z.object({ slug: z.string().trim().min(1).max(200) }))
  .handler(async ({ data: input }) => {
    const { rows } = await zite.sql({
      query: `SELECT ${ARTICLE_SUMMARY_COLUMNS}, a."body", a."categoryId"
              FROM "Articles" a LEFT JOIN "Categories" c ON c.id::text = a."categoryId"
              WHERE (a."slug" = $1 OR a.id::text = $1) AND a."status" = 'Published'
              LIMIT 1`,
      params: [input.slug],
    });
    const row = rows[0];
    if (!row) return { article: null, related: [] };
    const categoryId = text(row.categoryId);
    const related = categoryId
      ? await zite.sql({
          query: `SELECT ${ARTICLE_SUMMARY_COLUMNS}
                  FROM "Articles" a LEFT JOIN "Categories" c ON c.id::text = a."categoryId"
                  WHERE a."categoryId" = $1 AND a."status" = 'Published' AND a.id::text <> $2
                  ORDER BY a."views" DESC NULLS LAST
                  LIMIT 5`,
          params: [categoryId, String(row.id)],
        })
      : { rows: [] };
    return {
      article: { ...toArticleSummary(row), body: text(row.body) },
      related: related.rows.map(toArticleSummary),
    };
  });

export type GetArticleBySlugOutputType = Awaited<ReturnType<typeof getArticleBySlug>>;
