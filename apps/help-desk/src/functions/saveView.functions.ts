import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe } from '../server/agents';
import { compactFilters, viewFiltersSchema } from '../server/settings';
import { num, text } from '../server/util';

export const saveView = signedInFn({
  method: 'POST',
  description: 'Create or edit a saved view: its name, filters and whether the whole team sees it',
})
  .validator(z.object({
    id: z.string().optional(),
    name: z.string().trim().min(1, 'Give the view a name').max(80).optional(),
    filters: viewFiltersSchema.optional(),
    shared: z.boolean().optional(),
  }))
  .handler(async ({ data: input, context }) => {
    const me = await getMe(context);
    const isAdmin = me.role === 'Admin';
    // Anyone can keep views for themselves; only admins publish them to the team.
    if (input.shared && !isAdmin) throw new ZiteError('Only admins can share views with the team', 'FORBIDDEN');

    const record: Record<string, unknown> = {};
    if (input.name !== undefined) record.name = input.name;
    if (input.filters !== undefined) record.filters = JSON.stringify(compactFilters(input.filters));
    if (input.shared !== undefined) record.shared = input.shared;

    if (input.id) {
      const existing = await zite.views.findOne({ id: input.id });
      if (!existing) throw new ZiteError('That view no longer exists', 'NOT_FOUND');
      if (!isAdmin && (existing.ownerId !== me.id || existing.shared)) throw new ZiteError('Only admins can change this', 'FORBIDDEN');
      await zite.views.update({ id: input.id, record });
      return { id: input.id };
    }

    if (!input.name) throw new ZiteError('Give the view a name', 'BAD_REQUEST');
    const { rows } = await zite.sql({ query: `SELECT COALESCE(MAX("position"), 0) AS "max" FROM "Views"` });
    const created = await zite.views.create({
      record: {
        name: input.name,
        filters: text(record.filters) || '{}',
        ownerId: me.id,
        shared: input.shared ?? false,
        position: num(rows[0]?.max) + 1,
      },
    });
    return { id: created.id };
  });

export type SaveViewInputType = NonNullable<Parameters<typeof saveView>[0]>['data'];
