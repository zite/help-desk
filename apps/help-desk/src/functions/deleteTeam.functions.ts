import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { assertAdmin } from '../server/agents';
import { parseFilters, plural } from '../server/settings';
import { text } from '../server/util';

export const deleteTeam = signedInFn({
  method: 'POST',
  description: 'Delete a team that no tickets belong to; its members become teamless',
})
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data: input, context }) => {
    await assertAdmin(context);
    const { rows } = await zite.sql({ query: `SELECT COUNT(*) AS "n" FROM "Tickets" WHERE "teamId" = $1`, params: [input.id] });
    const n = Number(rows[0]?.n ?? 0);
    if (n > 0) {
      throw new ZiteError(`${plural(n, 'ticket')} still belong to this team. Move them to another team first.`, 'CONFLICT');
    }
    const members = await zite.agents.findAll({ filters: { teamId: input.id }, limit: 500 });
    for (const a of members.records) await zite.agents.update({ id: a.id, record: { teamId: '' } });
    const views = await zite.views.findAll({ filters: { filters: { contains: input.id } }, limit: 500 });
    for (const v of views.records) {
      const f = parseFilters(text(v.filters));
      if (f.teamIds?.includes(input.id)) {
        await zite.views.update({ id: v.id, record: { filters: JSON.stringify({ ...f, teamIds: f.teamIds.filter(t => t !== input.id) }) } });
      }
    }
    await zite.teams.delete({ id: input.id });
    return { success: true };
  });
