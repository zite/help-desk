import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { assertAdmin, toAgent } from '../server/agents';
import { agentSchema } from '../server/schemas';

export const saveAgent = signedInFn({
  method: 'POST',
  description: 'Add a team member, or change one: name, role, team or whether they are active',
})
  .validator(z.object({
    id: z.string().optional(),
    name: z.string().trim().min(1, 'Add a name').max(120).optional(),
    email: z.string().trim().toLowerCase().email('Enter a valid email address').optional(),
    role: z.enum(['Admin', 'Agent']).optional(),
    teamId: z.string().nullable().optional(),
    active: z.boolean().optional(),
  }))
  .handler(async ({ data: input, context }) => {
    const me = await assertAdmin(context);
    const { id, ...fields } = input;

    if (fields.teamId) {
      const team = await zite.teams.findOne({ id: fields.teamId });
      if (!team) throw new ZiteError('That team no longer exists', 'BAD_REQUEST');
    }
    if (fields.email) {
      const { records } = await zite.agents.findAll({ filters: { email: fields.email }, limit: 2 });
      if (records.some(r => r.id !== id)) throw new ZiteError('Someone on the team already uses that email', 'CONFLICT');
    }

    if (!id) {
      if (!fields.name || !fields.email) throw new ZiteError('Add a name and an email', 'BAD_REQUEST');
      const created = await zite.agents.create({
        record: { name: fields.name, email: fields.email, role: fields.role ?? 'Agent', teamId: fields.teamId ?? '', active: fields.active ?? true, signature: '' },
      });
      return { agent: toAgent(created) };
    }

    if (id === me.id && (fields.role === 'Agent' || fields.active === false)) {
      throw new ZiteError('You can’t remove your own admin access. Ask another admin.', 'BAD_REQUEST');
    }
    const existing = await zite.agents.findOne({ id });
    if (!existing) throw new ZiteError('That team member no longer exists', 'NOT_FOUND');

    const record: Record<string, unknown> = {};
    if (fields.name !== undefined) record.name = fields.name;
    if (fields.email !== undefined) record.email = fields.email;
    if (fields.role !== undefined) record.role = fields.role;
    if (fields.teamId !== undefined) record.teamId = fields.teamId ?? '';
    if (fields.active !== undefined) record.active = fields.active;
    if (Object.keys(record).length) await zite.agents.update({ id, record });
    return { agent: toAgent({ ...existing, ...record } as typeof existing) };
  });

export type SaveAgentInputType = NonNullable<Parameters<typeof saveAgent>[0]>['data'];
