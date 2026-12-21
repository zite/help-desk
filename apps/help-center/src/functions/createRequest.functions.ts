import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { findOrCreateCaller, loadRequestDetail, slaDueDates } from '../server/requests';
import { previewOf } from '../server/util';

const TOPIC_TAGS = { billing: 'billing', technical: 'bug', howto: 'onboarding', other: '' } as const;

export const createRequest = signedInFn({
  method: 'POST',
  description: 'Submit a new request from the Help Center as the signed-in customer',
})
  .validator(z.object({
    subject: z.string().trim().min(1).max(300),
    body: z.string().trim().min(1).max(20000),
    topic: z.enum(['billing', 'technical', 'howto', 'other']).default('other'),
  }))
  .handler(async ({ data: input, context }) => {
    const caller = await findOrCreateCaller(context);
    const now = new Date();
    const nowIso = now.toISOString();
    const priority = 'Normal';
    const due = await slaDueDates(priority, now);
    const ticket = await zite.tickets.create({
      record: {
        subject: input.subject,
        status: 'New',
        priority,
        channel: 'Help center',
        customerId: caller.id,
        assigneeId: '',
        teamId: '',
        tags: TOPIC_TAGS[input.topic],
        preview: previewOf(input.body),
        openedAt: nowIso,
        lastMessageAt: nowIso,
        lastCustomerMessageAt: nowIso,
        firstResponseAt: null,
        firstResponseDueAt: due.firstResponseDueAt,
        resolutionDueAt: due.resolutionDueAt,
        solvedAt: null,
        snoozedUntil: null,
        awaitingAgent: true,
        csatRating: null,
        csatComment: null,
        csatAt: null,
      },
    });
    await zite.messages.create({
      record: { ticketId: ticket.id, body: input.body, kind: 'Reply', authorType: 'Customer', authorId: caller.id, authorName: caller.name, sentAt: nowIso },
    });
    return { request: await loadRequestDetail(context, ticket.id) };
  });
