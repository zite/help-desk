import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { assertAdmin } from '../server/agents';
import { rewriteTag } from '../server/settings';
import { text } from '../server/util';

export const deleteTag = signedInFn({
  method: 'POST',
  description: 'Delete a tag and remove it from every ticket, macro and view',
})
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data: input, context }) => {
    await assertAdmin(context);
    const existing = await zite.tags.findOne({ id: input.id });
    if (!existing) throw new ZiteError('That tag no longer exists', 'NOT_FOUND');
    await rewriteTag(text(existing.name).toLowerCase(), null);
    await zite.tags.delete({ id: input.id });
    return { success: true };
  });
