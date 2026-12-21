import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe } from '../server/agents';
import {
  AGENTS,
  CUSTOMERS,
  HISTORY_SUBJECTS,
  MACROS,
  ORGANIZATIONS,
  SETTINGS,
  SLA_POLICIES,
  TAGS,
  TEAMS,
  TICKETS,
  VIEWS,
  type SeedTicket,
} from '../server/seedData';
import { seedKnowledgeBase } from '../server/seedKb';
import { previewOf, text } from '../server/util';

const MIN = 60_000;

type MessageInput = { ticketId: string; body: string; kind: string; authorType: string; authorId: string; authorName: string; sentAt: string };

async function bulk<T>(items: T[], create: (chunk: T[]) => Promise<{ records: { id: string }[] }>) {
  const ids: string[] = [];
  for (let i = 0; i < items.length; i += 100) {
    const { records } = await create(items.slice(i, i + 100));
    ids.push(...records.map(r => r.id));
  }
  return ids;
}

export const seedSampleData = signedInFn({
  method: 'POST',
  description: 'Load a sample help desk (agents, customers, tickets, macros, SLAs, articles) the first time the desk is opened',
})
  .validator(z.object({}))
  .handler(async ({ context }) => {
    const me = await getMe(context);
    const existing = await zite.tickets.findAll({ limit: 1, fields: ['id'] });
    if (existing.records.length > 0) return { created: 0 };

    const now = Date.now();
    const at = (minutesAgo: number) => new Date(now - minutesAgo * MIN).toISOString();

    const { records: settings } = await zite.settings.findAll({ limit: 1 });
    if (settings.length === 0) await zite.settings.create({ record: SETTINGS });

    const teamIds = Object.fromEntries(
      (await bulk(TEAMS, c => zite.teams.bulkCreate({ records: c.map(t => ({ name: t.name, description: t.description })) })))
        .map((id, i) => [TEAMS[i].key, id]),
    );

    const agentIds: Record<string, string> = { me: me.id };
    const agentNames: Record<string, string> = { me: me.name };
    const createdAgents = await bulk(AGENTS, c =>
      zite.agents.bulkCreate({
        records: c.map(a => ({ name: a.name, email: a.email, role: a.role, teamId: teamIds[a.team], active: true, signature: '' })),
        matchOn: ['email'],
      }),
    );
    AGENTS.forEach((a, i) => {
      agentIds[a.key] = createdAgents[i];
      agentNames[a.key] = a.name;
    });
    if (!me.teamId) await zite.agents.update({ id: me.id, record: { teamId: teamIds.support } });

    const orgIds = Object.fromEntries(
      (await bulk(ORGANIZATIONS, c => zite.organizations.bulkCreate({ records: c.map(o => ({ name: o.name, domain: o.domain, tier: o.tier, notes: o.notes })) })))
        .map((id, i) => [ORGANIZATIONS[i].key, id]),
    );

    const customerIds: Record<string, string> = {};
    const customerNames: Record<string, string> = {};
    (
      await bulk(CUSTOMERS, c =>
        zite.customers.bulkCreate({
          records: c.map(cu => ({
            name: cu.name,
            email: cu.email,
            organizationId: cu.org ? orgIds[cu.org] : '',
            title: cu.title,
            location: cu.location,
            phone: cu.phone,
            notes: '',
          })),
          matchOn: ['email'],
        }),
      )
    ).forEach((id, i) => {
      customerIds[CUSTOMERS[i].key] = id;
      customerNames[CUSTOMERS[i].key] = CUSTOMERS[i].name;
    });

    const { records: knownTags } = await zite.tags.findAll({ limit: 1000 });
    const known = new Set(knownTags.map(t => text(t.name)));
    const freshTags = TAGS.filter(t => !known.has(t.name));
    if (freshTags.length) await zite.tags.bulkCreate({ records: freshTags });

    const { records: policies } = await zite.slaPolicies.findAll({ limit: 10 });
    if (policies.length === 0) await zite.slaPolicies.bulkCreate({ records: SLA_POLICIES.map(p => ({ ...p, active: true })) });
    const sla = Object.fromEntries(SLA_POLICIES.map(p => [p.priority, p]));

    const { records: macros } = await zite.macros.findAll({ limit: 1 });
    if (macros.length === 0) await zite.macros.bulkCreate({ records: MACROS });

    const { records: views } = await zite.views.findAll({ limit: 1 });
    if (views.length === 0) {
      await zite.views.bulkCreate({ records: VIEWS.map(v => ({ name: v.name, filters: JSON.stringify(v.filters), ownerId: me.id, shared: true, position: v.position })) });
    }

    // ---- Tickets -----------------------------------------------------------

    type Built = { record: Record<string, unknown>; messages: Omit<MessageInput, 'ticketId'>[] };
    const author = (who: string, customerKey: string) =>
      who === 'customer'
        ? { authorType: 'Customer', authorId: customerIds[customerKey], authorName: customerNames[customerKey] }
        : { authorType: 'Agent', authorId: agentIds[who], authorName: agentNames[who] };

    const build = (t: SeedTicket): Built => {
      const opened = t.openedMinutesAgo;
      const msgs = [...t.messages].sort((a, b) => b[1] - a[1]);
      const replies = msgs.filter(m => m[3] !== 'Note');
      const firstAgent = replies.find(m => m[0] !== 'customer');
      const lastReply = replies[replies.length - 1];
      const lastCustomer = [...replies].reverse().find(m => m[0] === 'customer');
      const done = t.status === 'Solved' || t.status === 'Closed';
      const solvedAgo = done ? Math.max(1, lastReply[1] - 12) : null;
      const policy = sla[t.priority];
      const assignee = t.assignee ? agentIds[t.assignee] : '';
      const messages: Built['messages'] = msgs.map(([who, ago, body, kind]) => ({
        body,
        kind: kind ?? 'Reply',
        ...author(who, t.customer),
        sentAt: at(ago),
      }));
      if (t.assignee) {
        const firstAgentAgo = firstAgent?.[1] ?? Math.max(1, opened - 3);
        messages.push({ body: `${agentNames[t.assignee]} took the ticket`, kind: 'Event', authorType: 'System', authorId: assignee, authorName: agentNames[t.assignee], sentAt: at(firstAgentAgo + 1) });
      }
      if (done && solvedAgo != null && t.assignee) {
        messages.push({ body: `${agentNames[t.assignee]} set status to Solved`, kind: 'Event', authorType: 'System', authorId: assignee, authorName: agentNames[t.assignee], sentAt: at(solvedAgo) });
      }
      return {
        record: {
          subject: t.subject,
          status: t.status,
          priority: t.priority,
          channel: t.channel,
          customerId: customerIds[t.customer],
          assigneeId: assignee,
          teamId: teamIds[t.team],
          tags: t.tags.join(','),
          preview: previewOf(lastReply[2]),
          openedAt: at(opened),
          lastMessageAt: at(lastReply[1]),
          lastCustomerMessageAt: lastCustomer ? at(lastCustomer[1]) : null,
          firstResponseAt: firstAgent ? at(firstAgent[1]) : null,
          firstResponseDueAt: at(opened - policy.firstResponseMinutes),
          resolutionDueAt: at(opened - policy.resolutionMinutes),
          solvedAt: solvedAgo != null ? at(solvedAgo) : null,
          snoozedUntil: t.snoozeHours ? new Date(now + t.snoozeHours * 3600_000).toISOString() : null,
          awaitingAgent: !done && lastReply[0] === 'customer',
          csatRating: t.csat?.rating ?? null,
          csatComment: t.csat?.comment ?? '',
          csatAt: t.csat && solvedAgo != null ? at(Math.max(0, solvedAgo - 90)) : null,
        },
        messages,
      };
    };

    // A month of resolved history, so reports and customer timelines have depth.
    const agentKeys = ['me', 'maya', 'jonah', 'priya', 'theo', 'sofia'];
    const customerKeys = CUSTOMERS.map(c => c.key);
    const priorities = ['Normal', 'Normal', 'Low', 'High', 'Normal', 'Urgent', 'Normal', 'Low'];
    const channels = ['Email', 'Email', 'Help center', 'Chat', 'Email', 'Phone'];
    const history: SeedTicket[] = Array.from({ length: 48 }, (_, i) => {
      const [subject, tag] = HISTORY_SUBJECTS[i % HISTORY_SUBJECTS.length];
      const priority = priorities[i % priorities.length];
      const openedAgo = 60 * 24 * (1.5 + ((i * 29) % 29)) + ((i * 137) % 600);
      const firstReply = 12 + ((i * 53) % (priority === 'Urgent' ? 50 : 420));
      // Resolved at least an hour ago, so no message ever lands in the future.
      const resolve = Math.min(firstReply + 45 + ((i * 211) % 2200), openedAgo - 60);
      const agent = agentKeys[i % agentKeys.length];
      const customer = customerKeys[(i * 5) % customerKeys.length];
      const rated = i % 10 < 7;
      const name = CUSTOMERS.find(c => c.key === customer)!.name.split(' ')[0];
      return {
        subject,
        status: openedAgo > 60 * 24 * 10 ? 'Closed' : 'Solved',
        priority,
        channel: channels[i % channels.length],
        customer,
        assignee: agent,
        team: tag === 'billing' || tag === 'invoice' || tag === 'refund' ? 'billing' : tag === 'bug' || tag === 'sso' || tag === 'integrations' || tag === 'login' ? 'technical' : 'support',
        tags: tag ? [tag] : [],
        openedMinutesAgo: openedAgo,
        csat: rated ? { rating: i % 9 === 4 ? 'Bad' : 'Good' } : undefined,
        messages: [
          ['customer', openedAgo, `Hi there, ${subject.charAt(0).toLowerCase()}${subject.slice(1).replace(/\?$/, '')}? Could you point me in the right direction?`],
          [agent, openedAgo - firstReply, `Hi ${name}, thanks for getting in touch! Here’s how to do that, step by step. Let me know if anything doesn’t look right.`],
          ['customer', openedAgo - firstReply - 20, 'That worked, thank you!'],
          [agent, openedAgo - resolve, `Glad to hear it, ${name}. I’ll mark this as solved, but just reply if you need anything else.`],
        ],
      };
    });

    const built = [...TICKETS, ...history].map(build);
    const ticketIds = await bulk(built, c => zite.tickets.bulkCreate({ records: c.map(b => b.record) }));
    const messages: MessageInput[] = built.flatMap((b, i) => b.messages.map(m => ({ ...m, ticketId: ticketIds[i] })));
    await bulk(messages, c => zite.messages.bulkCreate({ records: c }));

    const articles = await seedKnowledgeBase(me.id);
    return { created: ticketIds.length + articles };
  });

