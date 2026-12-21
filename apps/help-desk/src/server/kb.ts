import { z } from 'zod/v3';
import { zite } from 'zitejs/db';
import { iso, nullable, num, text } from './util';

export const articleStatusSchema = z.enum(['Draft', 'Published']);

export const categorySchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string(),
  icon: z.string().nullable(),
  position: z.number(),
});

export const articleSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  categoryId: z.string().nullable(),
  excerpt: z.string(),
  status: articleStatusSchema,
  views: z.number(),
  helpfulYes: z.number(),
  helpfulNo: z.number(),
  authorId: z.string().nullable(),
  updatedAt: z.string().nullable(),
});

export const articleSchema = articleSummarySchema.extend({
  body: z.string(),
  publishedAt: z.string().nullable(),
  createdAt: z.string().nullable(),
});

export type KbCategory = z.infer<typeof categorySchema>;
export type KbArticleSummary = z.infer<typeof articleSummarySchema>;
export type KbArticle = z.infer<typeof articleSchema>;

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
}

/** A slug no other row in the table uses: `base`, then `base-2`, `base-3`… */
export async function uniqueSlug(table: 'Articles' | 'Categories', source: string, exceptId: string | null, fallback: string) {
  const base = slugify(source) || fallback;
  const { rows } = await zite.sql({
    query: `SELECT "slug" FROM "${table}" WHERE ("slug" = $1 OR "slug" LIKE $2) AND id::text <> $3`,
    params: [base, `${base}-%`, exceptId ?? ''],
  });
  const taken = new Set(rows.map(r => text(r.slug)));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

const status = (v: unknown) => (text(v) === 'Published' ? 'Published' : 'Draft') as 'Draft' | 'Published';

export function toCategory(r: Record<string, unknown>): KbCategory {
  return {
    id: text(r.id),
    name: text(r.name),
    slug: text(r.slug),
    description: text(r.description),
    icon: nullable(r.icon),
    position: num(r.position),
  };
}

export function toArticleSummary(r: Record<string, unknown>): KbArticleSummary {
  return {
    id: text(r.id),
    title: text(r.title),
    slug: text(r.slug),
    categoryId: nullable(r.categoryId),
    excerpt: text(r.excerpt),
    status: status(r.status),
    views: num(r.views),
    helpfulYes: num(r.helpfulYes),
    helpfulNo: num(r.helpfulNo),
    authorId: nullable(r.authorId),
    updatedAt: iso(r.updated_at),
  };
}

export const CATEGORY_COLUMNS = `id::text AS id, "name", "slug", "description", "icon", "position"`;
export const SUMMARY_COLUMNS = `id::text AS id, "title", "slug", "categoryId", "excerpt", "status", "views", "helpfulYes", "helpfulNo", "authorId", updated_at`;

export async function loadArticle(id: string): Promise<KbArticle | null> {
  const { rows } = await zite.sql({
    query: `SELECT ${SUMMARY_COLUMNS}, "body", "publishedAt", created_at FROM "Articles" WHERE id::text = $1`,
    params: [id],
  });
  const r = rows[0];
  if (!r) return null;
  return { ...toArticleSummary(r), body: text(r.body), publishedAt: iso(r.publishedAt), createdAt: iso(r.created_at) };
}
