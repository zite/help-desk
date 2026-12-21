import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { assertAdmin } from '../server/agents';
import { rewriteTag, tagName } from '../server/settings';
import { text } from '../server/util';

export const saveTag = signedInFn({
  method: 'POST',
  description: 'Create a tag, recolour it, or rename it (renaming updates every ticket, macro and view that uses it)',
})
  .validator(z.object({
    id: z.string().optional(),
    name: tagName,
    color: z.string().trim().max(20).optional(),
  }))
  .handler(async ({ data: input, context }) => {
    await assertAdmin(context);
    const { records } = await zite.tags.findAll({ limit: 2000 });
    if (records.some(t => t.id !== input.id && text(t.name).toLowerCase() === input.name)) {
      throw new ZiteError(`There’s already a tag called #${input.name}`, 'CONFLICT');
    }
    if (input.id) {
      const existing = records.find(t => t.id === input.id);
      if (!existing) throw new ZiteError('That tag no longer exists', 'NOT_FOUND');
      const color = input.color ?? text(existing.color);
      const before = text(existing.name).toLowerCase();
      await zite.tags.update({ id: input.id, record: { name: input.name, color } });
      if (before !== input.name) await rewriteTag(before, input.name);
      return { tag: { id: input.id, name: input.name, color } };
    }
    const created = await zite.tags.create({ record: { name: input.name, color: input.color ?? '' } });
    return { tag: { id: created.id, name: input.name, color: text(created.color) } };
  });

export type SaveTagInputType = NonNullable<Parameters<typeof saveTag>[0]>['data'];
