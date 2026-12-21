import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { assertAdmin } from '../server/agents';
import { text } from '../server/util';

export const saveTeam = signedInFn({
  method: 'POST',
  description: 'Create a team or rename one',
})
  .validator(z.object({
    id: z.string().optional(),
    name: z.string().trim().min(1, 'Give the team a name').max(80),
    description: z.string().trim().max(240).optional(),
  }))
  .handler(async ({ data: input, context }) => {
    await assertAdmin(context);
    const { records } = await zite.teams.findAll({ limit: 500 });
    if (records.some(t => t.id !== input.id && text(t.name).toLowerCase() === input.name.toLowerCase())) {
      throw new ZiteError(`There’s already a team called ${input.name}`, 'CONFLICT');
    }
    if (input.id) {
      const existing = records.find(t => t.id === input.id);
      if (!existing) throw new ZiteError('That team no longer exists', 'NOT_FOUND');
      const description = input.description ?? text(existing.description);
      await zite.teams.update({ id: input.id, record: { name: input.name, description } });
      return { team: { id: input.id, name: input.name, description } };
    }
    const created = await zite.teams.create({ record: { name: input.name, description: input.description ?? '' } });
    return { team: { id: created.id, name: text(created.name), description: text(created.description) } };
  });

export type SaveTeamInputType = NonNullable<Parameters<typeof saveTeam>[0]>['data'];
