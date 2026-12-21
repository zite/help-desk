import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { ARTICLE_SUMMARY_COLUMNS, loadCategories, toArticleSummary } from '../server/articles';
import { loadSettings } from '../server/settings';

export const getHelpCenter = publicFn({
  method: 'GET',
  description: 'Public Help Center home: settings, categories with published article counts, and the most viewed articles',
})
  .validator(z.object({}).default({}))
  .handler(async () => {
    const [settings, categories, popular] = await Promise.all([
      loadSettings(),
      loadCategories(),
      zite.sql({
        query: `SELECT ${ARTICLE_SUMMARY_COLUMNS}
                FROM "Articles" a LEFT JOIN "Categories" c ON c.id::text = a."categoryId"
                WHERE a."status" = 'Published'
                ORDER BY a."views" DESC NULLS LAST, a."publishedAt" DESC NULLS LAST
                LIMIT 6`,
      }),
    ]);
    return { settings, categories, popular: popular.rows.map(toArticleSummary) };
  });

export type GetHelpCenterOutputType = Awaited<ReturnType<typeof getHelpCenter>>;
