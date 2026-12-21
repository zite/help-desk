import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe } from '../server/agents';
import { applyTicketPatch } from '../server/patch';
import { messageSchema, ticketPatchSchema, ticketRowSchema } from '../server/schemas';
import { loadTicketRow } from '../server/tickets';
import { previewOf } from '../server/util';

export const replyToTicket = signedInFn({
  method: 'POST',
  description: 'Send a public reply or add an internal note to a ticket, optionally changing it in the same step',
})
  .validator(z.object({
    ticketId: z.string().min(1),
    body: z.string().trim().min(1).max(20000),
    kind: z.enum(['Reply', 'Note']),
    patch: ticketPatchSchema.optional(),
    macroId: z.string().optional(),
  }))
  .handler(async ({ data: input, context }) => {
    const me = await getMe(context);
    const ticket = await zite.tickets.findOne({ id: input.ticketId });
    if (!ticket) throw new ZiteError('Ticket not found', 'NOT_FOUND');
    if (ticket.status === 'Closed' && input.kind === 'Reply') {
      throw new ZiteError('This ticket is closed. Open a follow-up ticket instead.', 'CONFLICT');
    }

    const now = new Date().toISOString();
    const body = input.kind === 'Reply' && me.signature ? `${input.body}\n\n${me.signature}` : input.body;
    const created = await zite.messages.create({
      record: { ticketId: input.ticketId, body, kind: input.kind, authorType: 'Agent', authorId: me.id, authorName: me.name, sentAt: now },
    });

    if (input.kind === 'Reply') {
      const record: Record<string, unknown> = { lastMessageAt: now, preview: previewOf(input.body), awaitingAgent: false };
      if (!ticket.firstResponseAt) record.firstResponseAt = now;
      // Replying to an unowned ticket makes it yours.
      if (!ticket.assigneeId) record.assigneeId = me.id;
      await zite.tickets.update({ id: input.ticketId, record });
    }

    // A reply waits on the customer unless the agent chose otherwise.
    const patch = { ...(input.patch ?? {}) };
    if (input.kind === 'Reply' && patch.status === undefined && ticket.status !== 'Solved') patch.status = 'Pending';
    if (Object.keys(patch).length) await applyTicketPatch(input.ticketId, patch, me);

    if (input.macroId) {
      const macro = await zite.macros.findOne({ id: input.macroId });
      if (macro) await zite.macros.update({ id: macro.id, record: { uses: (macro.uses ?? 0) + 1 } });
    }

    return {
      message: {
        id: created.id,
        ticketId: input.ticketId,
        body,
        kind: input.kind,
        authorType: 'Agent',
        authorId: me.id,
        authorName: me.name,
        sentAt: now,
      },
      ticket: await loadTicketRow(input.ticketId),
    };
  });
