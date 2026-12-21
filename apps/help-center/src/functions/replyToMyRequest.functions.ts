import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { loadOwnedTicket, loadRequestDetail } from '../server/requests';
import { previewOf, text } from '../server/util';

export const replyToMyRequest = signedInFn({
  method: 'POST',
  description: 'Add a reply from the signed-in customer to one of their requests. Reopens Pending and Solved requests; refuses Closed ones.',
})
  .validator(z.object({ id: z.string().min(1), body: z.string().trim().min(1).max(20000) }))
  .handler(async ({ data: input, context }) => {
    const { caller, ticket } = await loadOwnedTicket(context, input.id);
    const status = text(ticket.status);
    if (status === 'Closed') {
      throw new ZiteError({ code: 'CONFLICT', message: 'Request is closed', userFacingMessage: 'This request is closed. Submit a new request and we’ll pick it up.' });
    }
    const now = new Date().toISOString();
    await zite.messages.create({
      record: { ticketId: input.id, body: input.body, kind: 'Reply', authorType: 'Customer', authorId: caller.id, authorName: caller.name, sentAt: now },
    });
    const reopen = status === 'Pending' || status === 'Solved';
    await zite.tickets.update({
      id: input.id,
      record: {
        lastMessageAt: now,
        lastCustomerMessageAt: now,
        awaitingAgent: true,
        preview: previewOf(input.body),
        ...(reopen ? { status: 'Open' } : {}),
        ...(status === 'Solved' ? { solvedAt: null } : {}),
      },
    });
    if (reopen) {
      await zite.messages.create({
        record: {
          ticketId: input.id,
          body: `${caller.name} replied, reopening the ticket`,
          kind: 'Event',
          authorType: 'System',
          authorId: caller.id,
          authorName: caller.name,
          sentAt: now,
        },
      });
    }
    return { request: await loadRequestDetail(context, input.id) };
  });
