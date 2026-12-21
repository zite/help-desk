import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { getMe } from '../server/agents';
import { applyTicketPatch } from '../server/patch';
import { ticketPatchSchema, ticketRowSchema } from '../server/schemas';
import { loadTicketRow } from '../server/tickets';

export const updateTicket = signedInFn({
  method: 'POST',
  description: 'Change a ticket: status, priority, assignee, team, tags, snooze, subject or requester',
})
  .validator(z.object({ id: z.string().min(1), patch: ticketPatchSchema }))
  .handler(async ({ data: input, context }) => {
    const me = await getMe(context);
    await applyTicketPatch(input.id, input.patch, me);
    return { ticket: await loadTicketRow(input.id) };
  });
