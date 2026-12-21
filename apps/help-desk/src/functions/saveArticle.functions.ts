import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe } from '../server/agents';
import { articleSchema, articleStatusSchema, loadArticle, uniqueSlug } from '../server/kb';

export const saveArticle = signedInFn({
  method: 'POST',
  description: 'Create a knowledge base article, or update one. Slugs follow the title until the article is first published.',
})
  .validator(z.object({
    id: z.string().min(1).optional(),
    title: z.string().max(200).optional(),
    excerpt: z.string().max(400).optional(),
    body: z.string().max(100_000).optional(),
    categoryId: z.string().nullable().optional(),
    status: articleStatusSchema.optional(),
  }))
  .handler(async ({ data: input, context }) => {
    const me = await getMe(context);
    const { id, title, excerpt, body, categoryId, status } = input;

    if (categoryId) {
      const category = await zite.categories.findOne({ id: categoryId, fields: ['id'] });
      if (!category) throw new ZiteError('That category no longer exists', 'NOT_FOUND');
    }

    if (!id) {
      const cleanTitle = (title ?? '').trim();
      const created = await zite.articles.create({
        record: {
          title: cleanTitle,
          slug: await uniqueSlug('Articles', cleanTitle, null, 'untitled'),
          categoryId: categoryId ?? '',
          excerpt: excerpt ?? '',
          body: body ?? '',
          status: status ?? 'Draft',
          authorId: me.id,
          views: 0,
          helpfulYes: 0,
          helpfulNo: 0,
          publishedAt: status === 'Published' ? new Date().toISOString() : null,
        },
      });
      return { article: (await loadArticle(created.id))! };
    }

    const current = await loadArticle(id);
    if (!current) throw new ZiteError('Article not found', 'NOT_FOUND');

    const record: Partial<Record<'title' | 'slug' | 'excerpt' | 'body' | 'categoryId' | 'status' | 'publishedAt', string | null>> = {};
    if (title !== undefined && title.trim() !== current.title) {
      record.title = title.trim();
      // Published links stay stable; only drafts that were never live follow their title.
      if (!current.publishedAt) record.slug = await uniqueSlug('Articles', title, id, 'untitled');
    }
    if (excerpt !== undefined) record.excerpt = excerpt;
    if (body !== undefined) record.body = body;
    if (categoryId !== undefined) record.categoryId = categoryId ?? '';
    if (status !== undefined) {
      record.status = status;
      if (status === 'Published' && !current.publishedAt) record.publishedAt = new Date().toISOString();
    }
    if (Object.keys(record).length > 0) await zite.articles.update({ id, record });
    return { article: (await loadArticle(id))! };
  });
