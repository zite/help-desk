import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe } from '../server/agents';

export const deleteView = signedInFn({
  method: 'POST',
  description: 'Delete a saved view',
})
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data: input, context }) => {
    const me = await getMe(context);
    const existing = await zite.views.findOne({ id: input.id });
    if (!existing) return { success: true };
    if (me.role !== 'Admin' && (existing.ownerId !== me.id || existing.shared)) throw new ZiteError('Only admins can change this', 'FORBIDDEN');
    await zite.views.delete({ id: input.id });
    return { success: true };
  });
