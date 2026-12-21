import { zite } from 'zitejs/db';
import { iso, nullable, num, text } from './util';

export type ArticleSummary = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  categoryName: string | null;
  categorySlug: string | null;
  updatedAt: string | null;
};

export type CategorySummary = {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string | null;
  articleCount: number;
};

/** Columns for an article list row, joined to its category. Expects aliases `a` (Articles) and `c` (Categories). */
export const ARTICLE_SUMMARY_COLUMNS = `a.id, a."title", a."slug", a."excerpt", a.updated_at, a."publishedAt", c."name" AS "categoryName", c."slug" AS "categorySlug"`;

export function toArticleSummary(r: Record<string, unknown>): ArticleSummary {
  return {
    id: String(r.id),
    title: text(r.title) || 'Untitled article',
    slug: text(r.slug) || String(r.id),
    excerpt: text(r.excerpt),
    categoryName: nullable(r.categoryName),
    categorySlug: nullable(r.categorySlug),
    updatedAt: iso(r.updated_at) ?? iso(r.publishedAt),
  };
}

export function toCategorySummary(r: Record<string, unknown>): CategorySummary {
  return {
    id: String(r.id),
    name: text(r.name) || 'Untitled topic',
    slug: text(r.slug) || String(r.id),
    description: text(r.description),
    icon: nullable(r.icon),
    articleCount: num(r.articleCount),
  };
}

export async function loadCategories(): Promise<CategorySummary[]> {
  const { rows } = await zite.sql({
    query: `SELECT c.id, c."name", c."slug", c."description", c."icon", c."position",
              COUNT(a.id) AS "articleCount"
            FROM "Categories" c
            LEFT JOIN "Articles" a ON a."categoryId" = c.id::text AND a."status" = 'Published'
            GROUP BY c.id, c."name", c."slug", c."description", c."icon", c."position"
            ORDER BY c."position" ASC NULLS LAST, c."name" ASC`,
  });
  return rows.map(toCategorySummary);
}

/** Escape LIKE wildcards so a customer's "100%" searches for a literal percent sign. */
export function likePattern(q: string) {
  return `%${q.replace(/[\\%_]/g, m => `\\${m}`)}%`;
}
