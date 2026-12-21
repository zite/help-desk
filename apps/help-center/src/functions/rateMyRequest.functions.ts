import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { loadOwnedTicket, loadRequestDetail } from '../server/requests';
import { text } from '../server/util';

export const rateMyRequest = signedInFn({
  method: 'POST',
  description: 'Rate a solved or closed request Good or Bad, with an optional comment',
})
  .validator(z.object({ id: z.string().min(1), rating: z.enum(['Good', 'Bad']), comment: z.string().trim().max(2000).optional() }))
  .handler(async ({ data: input, context }) => {
    const { ticket } = await loadOwnedTicket(context, input.id);
    const status = text(ticket.status);
    if (status !== 'Solved' && status !== 'Closed') {
      throw new ZiteError({ code: 'CONFLICT', message: 'Request not solved', userFacingMessage: 'You can rate a request once it’s solved.' });
    }
    await zite.tickets.update({
      id: input.id,
      record: { csatRating: input.rating, csatComment: input.comment ?? '', csatAt: new Date().toISOString() },
    });
    return { request: await loadRequestDetail(context, input.id) };
  });
