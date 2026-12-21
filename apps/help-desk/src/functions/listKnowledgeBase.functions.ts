import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe } from '../server/agents';
import { articleSummarySchema, CATEGORY_COLUMNS, categorySchema, SUMMARY_COLUMNS, toArticleSummary, toCategory } from '../server/kb';

export const listKnowledgeBase = signedInFn({
  method: 'POST',
  description: 'Knowledge base categories in order, and every article without its body',
})
  .validator(z.object({}))
  .handler(async ({ context }) => {
    await getMe(context);
    const [categories, articles] = await Promise.all([
      zite.sql({ query: `SELECT ${CATEGORY_COLUMNS} FROM "Categories" ORDER BY "position" NULLS LAST, created_at` }),
      zite.sql({ query: `SELECT ${SUMMARY_COLUMNS} FROM "Articles" ORDER BY updated_at DESC` }),
    ]);
    return { categories: categories.rows.map(toCategory), articles: articles.rows.map(toArticleSummary) };
  });

export type ListKnowledgeBaseOutputType = Awaited<ReturnType<typeof listKnowledgeBase>>;
