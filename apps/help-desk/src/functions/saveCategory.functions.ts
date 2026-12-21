import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe } from '../server/agents';
import { CATEGORY_COLUMNS, categorySchema, toCategory, uniqueSlug } from '../server/kb';
import { num } from '../server/util';

export const saveCategory = signedInFn({
  method: 'POST',
  description: 'Create a knowledge base category (added last), or rename or restyle one',
})
  .validator(z.object({
    id: z.string().min(1).optional(),
    name: z.string().trim().min(1, 'Give the category a name').max(80),
    description: z.string().max(300).optional(),
    icon: z.string().max(40).nullable().optional(),
  }))
  .handler(async ({ data: input, context }) => {
    await getMe(context);
    const { id, name, description, icon } = input;
    let savedId = id;

    if (!id) {
      const { rows } = await zite.sql({ query: `SELECT COALESCE(MAX("position"), -1) AS "max" FROM "Categories"` });
      const created = await zite.categories.create({
        record: {
          name,
          slug: await uniqueSlug('Categories', name, null, 'category'),
          description: description ?? '',
          icon: icon ?? '',
          position: num(rows[0]?.max) + 1,
        },
      });
      savedId = created.id;
    } else {
      const current = await zite.categories.findOne({ id, fields: ['id', 'name'] });
      if (!current) throw new ZiteError('Category not found', 'NOT_FOUND');
      const record: { name?: string; slug?: string; description?: string; icon?: string } = {};
      if (name !== current.name) {
        record.name = name;
        record.slug = await uniqueSlug('Categories', name, id, 'category');
      }
      if (description !== undefined) record.description = description;
      if (icon !== undefined) record.icon = icon ?? '';
      if (Object.keys(record).length > 0) await zite.categories.update({ id, record });
    }

    const { rows } = await zite.sql({ query: `SELECT ${CATEGORY_COLUMNS} FROM "Categories" WHERE id::text = $1`, params: [savedId] });
    return { category: toCategory(rows[0]) };
  });
