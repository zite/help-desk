import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe } from '../server/agents';

export const getTagUsage = signedInFn({
  method: 'POST',
  description: 'How many tickets carry each tag',
})
  .validator(z.object({}))
  .handler(async ({ context }) => {
    await getMe(context);
    const { rows } = await zite.sql({
      query: `SELECT tag AS "name", COUNT(*) AS "count" FROM "Tickets" t, unnest(string_to_array(COALESCE(t."tags", ''), ',')) AS tag WHERE tag <> '' GROUP BY tag`,
    });
    const usage: Record<string, number> = {};
    for (const r of rows) usage[String(r.name).trim().toLowerCase()] = (usage[String(r.name).trim().toLowerCase()] ?? 0) + Number(r.count);
    return { usage };
  });

export type GetTagUsageOutputType = Awaited<ReturnType<typeof getTagUsage>>;
