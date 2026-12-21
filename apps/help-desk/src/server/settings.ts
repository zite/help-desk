import { z } from 'zod/v3';
import { zite } from 'zitejs/db';
import { joinTags, parseTags, text } from './util';

export const tagName = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Give the tag a name')
  .max(40, 'Keep tag names under 40 characters')
  .regex(/^[^,]+$/, 'Tag names can’t contain commas');

async function inChunks<T>(items: T[], size: number, fn: (item: T) => Promise<unknown>) {
  for (let i = 0; i < items.length; i += size) await Promise.all(items.slice(i, i + size).map(fn));
}

/**
 * Rename (`to` set) or remove (`to` null) a tag everywhere it's written down as
 * text: tickets and macros. Tags live in comma lists, so there's no foreign key
 * to cascade for us.
 */
export async function rewriteTag(from: string, to: string | null) {
  const swap = (tags: string[]) => joinTags(to ? tags.map(t => (t === from ? to : t)) : tags.filter(t => t !== from));

  if (from === to) return;

  // Every rewritten row drops out of the match, so re-query from the top until none are left.
  for (let pass = 0; pass < 50; pass++) {
    const { rows } = await zite.sql({
      query: `SELECT id::text AS "id", "tags" FROM "Tickets" WHERE $1 = ANY(string_to_array(COALESCE("tags", ''), ',')) LIMIT 500`,
      params: [from],
    });
    if (rows.length === 0) break;
    await inChunks(rows, 10, row => zite.tickets.update({ id: String(row.id), record: { tags: swap(parseTags(row.tags)) } }));
    if (rows.length < 500) break;
  }

  const macros = await zite.macros.findAll({ filters: { addTags: { contains: from } }, limit: 2000 });
  await inChunks(
    macros.records.filter(m => parseTags(m.addTags).includes(from)),
    10,
    m => zite.macros.update({ id: m.id, record: { addTags: swap(parseTags(m.addTags)) } }),
  );

  const views = await zite.views.findAll({ filters: { filters: { contains: from } }, limit: 2000 });
  await inChunks(views.records, 10, async v => {
    const parsed = parseFilters(text(v.filters));
    if (!parsed.tags?.includes(from)) return;
    const tags = to ? parsed.tags.map(t => (t === from ? to : t)) : parsed.tags.filter(t => t !== from);
    await zite.views.update({ id: v.id, record: { filters: JSON.stringify({ ...parsed, tags: [...new Set(tags)] }) } });
  });
}

export const viewFiltersSchema = z.object({
  statuses: z.array(z.string()).optional(),
  priorities: z.array(z.string()).optional(),
  assigneeIds: z.array(z.string()).optional(),
  teamIds: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  channels: z.array(z.string()).optional(),
});
export type ViewFilters = z.infer<typeof viewFiltersSchema>;

export function parseFilters(raw: string): ViewFilters {
  try {
    const parsed = viewFiltersSchema.safeParse(JSON.parse(raw || '{}'));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

/** Drop empty lists so a saved view only records the filters it actually uses. */
export function compactFilters(f: ViewFilters): ViewFilters {
  const out: ViewFilters = {};
  for (const key of Object.keys(f) as (keyof ViewFilters)[]) {
    const list = f[key];
    if (list && list.length) out[key] = [...new Set(list)];
  }
  return out;
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n.toLocaleString()} ${n === 1 ? one : many}`;
}
