import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { customerSchema, messageSchema, organizationSchema, ticketRowSchema } from '../server/schemas';
import { loadTicketRow, TICKET_SELECT, toTicketRow } from '../server/tickets';
import { iso, nullable, text } from '../server/util';

export const getTicket = signedInFn({
  method: 'GET',
  description: 'One ticket with its full timeline, the customer, their organization and their other tickets',
})
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data: input }) => {
    const ticket = await loadTicketRow(input.id);
    if (!ticket) throw new ZiteError('Ticket not found', 'NOT_FOUND');

    const [{ rows: messageRows }, customer, raw] = await Promise.all([
      zite.sql({
        query: `SELECT id, "ticketId", "body", "kind", "authorType", "authorId", "authorName", "sentAt", created_at
          FROM "Messages" WHERE "ticketId" = $1 ORDER BY COALESCE("sentAt", created_at) ASC, created_at ASC LIMIT 1000`,
        params: [input.id],
      }),
      ticket.customerId ? zite.customers.findOne({ id: ticket.customerId }) : Promise.resolve(undefined),
      zite.tickets.findOne({ id: input.id, fields: ['csatComment'] }),
    ]);

    const organization = customer?.organizationId ? await zite.organizations.findOne({ id: customer.organizationId }) : undefined;
    const { rows: otherRows } = ticket.customerId
      ? await zite.sql({
          query: `${TICKET_SELECT} WHERE t."customerId" = $1 AND t.id::text <> $2 ORDER BY COALESCE(t."openedAt", t.created_at) DESC LIMIT 20`,
          params: [ticket.customerId, input.id],
        })
      : { rows: [] };

    return {
      ticket,
      messages: messageRows.map(m => ({
        id: String(m.id),
        ticketId: text(m.ticketId),
        body: text(m.body),
        kind: text(m.kind) || 'Reply',
        authorType: text(m.authorType) || 'Customer',
        authorId: nullable(m.authorId),
        authorName: text(m.authorName),
        sentAt: iso(m.sentAt) ?? iso(m.created_at) ?? new Date().toISOString(),
      })),
      customer: customer
        ? {
            id: customer.id,
            name: text(customer.name),
            email: text(customer.email),
            organizationId: nullable(customer.organizationId),
            phone: text(customer.phone),
            title: text(customer.title),
            location: text(customer.location),
            notes: text(customer.notes),
            createdAt: '',
          }
        : null,
      organization: organization
        ? { id: organization.id, name: text(organization.name), domain: text(organization.domain), tier: text(organization.tier) || 'Standard', notes: text(organization.notes) }
        : null,
      otherTickets: otherRows.map(toTicketRow),
      csatComment: text(raw?.csatComment),
    };
  });

export type GetTicketOutputType = Awaited<ReturnType<typeof getTicket>>;
