import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe, toAgent } from '../server/agents';
import { agentSchema } from '../server/schemas';
import { queueCounts } from '../server/tickets';
import { nullable, num, text } from '../server/util';

export const bootstrap = signedInFn({
  method: 'POST',
  description: 'Load everything the desk needs on first paint: the signed-in agent, reference data and queue counts',
})
  .validator(z.object({}))
  .handler(async ({ context }) => {
    const me = await getMe(context);
    const [agents, teams, tags, macros, sla, views, settings, counts, any] = await Promise.all([
      zite.agents.findAll({ limit: 500 }),
      zite.teams.findAll({ limit: 200 }),
      zite.tags.findAll({ limit: 1000 }),
      zite.macros.findAll({ limit: 500 }),
      zite.slaPolicies.findAll({ limit: 50 }),
      zite.views.findAll({ limit: 200 }),
      zite.settings.findAll({ limit: 1 }),
      queueCounts(me.id),
      zite.tickets.findAll({ limit: 1, fields: ['id'] }),
    ]);
    const s = settings.records[0];
    const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

    return {
      me,
      agents: agents.records.map(toAgent).sort(byName),
      teams: teams.records.map(t => ({ id: t.id, name: text(t.name), description: text(t.description) })).sort(byName),
      tags: tags.records.map(t => ({ id: t.id, name: text(t.name).toLowerCase(), color: text(t.color) })).sort(byName),
      macros: macros.records
        .map(m => ({
          id: m.id,
          title: text(m.title),
          body: text(m.body),
          setStatus: nullable(m.setStatus),
          setPriority: nullable(m.setPriority),
          addTags: text(m.addTags).split(',').map(t => t.trim().toLowerCase()).filter(Boolean),
          uses: num(m.uses),
        }))
        .sort((a, b) => b.uses - a.uses || a.title.localeCompare(b.title)),
      slaPolicies: sla.records.map(p => ({
        id: p.id,
        name: text(p.name),
        priority: text(p.priority),
        firstResponseMinutes: num(p.firstResponseMinutes),
        resolutionMinutes: num(p.resolutionMinutes),
        active: p.active !== false,
      })),
      views: views.records
        .filter(v => v.shared || v.ownerId === me.id)
        .map(v => ({ id: v.id, name: text(v.name), filters: text(v.filters) || '{}', ownerId: nullable(v.ownerId), shared: v.shared === true, position: num(v.position) }))
        .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name)),
      settings: {
        id: s?.id ?? null,
        companyName: text(s?.companyName) || 'Your company',
        helpCenterTitle: text(s?.helpCenterTitle) || 'Help Center',
        tagline: text(s?.tagline),
        supportEmail: text(s?.supportEmail),
        csatEnabled: s?.csatEnabled !== false,
        autoCloseDays: num(s?.autoCloseDays) || 4,
      },
      counts,
      hasTickets: any.records.length > 0,
    };
  });

export type BootstrapOutputType = Awaited<ReturnType<typeof bootstrap>>;
