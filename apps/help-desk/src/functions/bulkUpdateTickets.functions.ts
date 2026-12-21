import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { getMe } from '../server/agents';
import { applyTicketPatch } from '../server/patch';
import { ticketPatchSchema } from '../server/schemas';

export const bulkUpdateTickets = signedInFn({
  method: 'POST',
  description: 'Apply the same change to several tickets at once',
})
  .validator(z.object({ ids: z.array(z.string().min(1)).min(1).max(200), patch: ticketPatchSchema }))
  .handler(async ({ data: input, context }) => {
    const me = await getMe(context);
    let updated = 0;
    // Small batches keep the database happy without serialising a 100-ticket action.
    for (let i = 0; i < input.ids.length; i += 8) {
      const results = await Promise.all(input.ids.slice(i, i + 8).map(id => applyTicketPatch(id, input.patch, me)));
      updated += results.filter(r => r.changed).length;
    }
    return { updated };
  });
