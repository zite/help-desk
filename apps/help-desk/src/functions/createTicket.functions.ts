import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe } from '../server/agents';
import { ensureTags } from '../server/patch';
import { ticketRowSchema } from '../server/schemas';
import { loadTicketRow, slaDueDates } from '../server/tickets';
import { joinTags, previewOf } from '../server/util';

export const createTicket = signedInFn({
  method: 'POST',
  description: 'Open a ticket on behalf of a customer (existing, or created from a name and email)',
})
  .validator(z.object({
    subject: z.string().trim().min(1).max(300),
    body: z.string().trim().min(1).max(20000),
    customerId: z.string().optional(),
    newCustomer: z.object({ name: z.string().trim().max(200), email: z.string().trim().email() }).optional(),
    priority: z.enum(['Urgent', 'High', 'Normal', 'Low']).default('Normal'),
    channel: z.enum(['Email', 'Help center', 'Chat', 'Phone']).default('Phone'),
    assigneeId: z.string().nullable().optional(),
    teamId: z.string().nullable().optional(),
    tags: z.array(z.string().trim().toLowerCase().min(1)).max(20).default([]),
    /** The agent writes the first message as the customer's words (a call log), or as an outbound reply. */
    firstMessageFrom: z.enum(['Customer', 'Agent']).default('Customer'),
  }))
  .handler(async ({ data: input, context }) => {
    const me = await getMe(context);

    let customerId = input.customerId;
    let customerName = '';
    if (!customerId) {
      if (!input.newCustomer) throw new ZiteError('Choose who this ticket is for', 'BAD_REQUEST');
      const email = input.newCustomer.email.toLowerCase();
      const { records } = await zite.customers.findAll({ filters: { email }, limit: 1 });
      if (records[0]) {
        customerId = records[0].id;
        customerName = records[0].name ?? email;
      } else {
        const name = input.newCustomer.name || email.split('@')[0];
        const domain = email.split('@')[1] ?? '';
        const { records: orgs } = domain ? await zite.organizations.findAll({ filters: { domain }, limit: 1 }) : { records: [] };
        const created = await zite.customers.create({ record: { name, email, organizationId: orgs[0]?.id ?? '' } });
        customerId = created.id;
        customerName = name;
      }
    } else {
      const c = await zite.customers.findOne({ id: customerId });
      if (!c) throw new ZiteError('That customer no longer exists', 'BAD_REQUEST');
      customerName = c.name ?? c.email ?? 'Customer';
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const due = await slaDueDates(input.priority, now);
    const outbound = input.firstMessageFrom === 'Agent';
    const ticket = await zite.tickets.create({
      record: {
        subject: input.subject,
        status: outbound ? 'Pending' : input.assigneeId ? 'Open' : 'New',
        priority: input.priority,
        channel: input.channel,
        customerId,
        assigneeId: input.assigneeId ?? '',
        teamId: input.teamId ?? '',
        tags: joinTags(input.tags),
        preview: previewOf(input.body),
        openedAt: nowIso,
        lastMessageAt: nowIso,
        lastCustomerMessageAt: outbound ? null : nowIso,
        firstResponseAt: outbound ? nowIso : null,
        firstResponseDueAt: due.firstResponseDueAt,
        resolutionDueAt: due.resolutionDueAt,
        awaitingAgent: !outbound,
      },
    });

    await zite.messages.bulkCreate({
      records: [
        {
          ticketId: ticket.id,
          body: input.body,
          kind: 'Reply',
          authorType: outbound ? 'Agent' : 'Customer',
          authorId: outbound ? me.id : customerId,
          authorName: outbound ? me.name : customerName,
          sentAt: nowIso,
        },
        { ticketId: ticket.id, body: `${me.name} opened the ticket by ${input.channel.toLowerCase()}`, kind: 'Event', authorType: 'System', authorId: me.id, authorName: me.name, sentAt: nowIso },
      ],
    });
    await ensureTags(input.tags);

    const row = await loadTicketRow(ticket.id);
    if (!row) throw new ZiteError('Ticket was created but could not be read back', 'INTERNAL_ERROR');
    return { ticket: row };
  });

export type CreateTicketInputType = NonNullable<Parameters<typeof createTicket>[0]>['data'];
