import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { assertAdmin } from '../server/agents';

const minutes = z.number().int().min(1, 'Targets must be at least a minute').max(60 * 24 * 90, 'Targets can be at most 90 days');

export const saveSlaPolicy = signedInFn({
  method: 'POST',
  description: 'Change the SLA targets for one priority (first reply and resolution, in minutes) or turn the policy on or off',
})
  .validator(z.object({
    priority: z.enum(['Urgent', 'High', 'Normal', 'Low']),
    firstResponseMinutes: minutes.optional(),
    resolutionMinutes: minutes.optional(),
    active: z.boolean().optional(),
  }))
  .handler(async ({ data: input, context }) => {
    await assertAdmin(context);
    const { priority, ...fields } = input;
    const { records } = await zite.slaPolicies.findAll({ filters: { priority }, limit: 1 });
    const existing = records[0];
    if (existing) {
      await zite.slaPolicies.update({ id: existing.id, record: fields });
      return { id: existing.id };
    }
    const created = await zite.slaPolicies.create({
      record: {
        name: `${priority} priority`,
        priority,
        firstResponseMinutes: fields.firstResponseMinutes ?? 240,
        resolutionMinutes: fields.resolutionMinutes ?? 2880,
        active: fields.active ?? true,
      },
    });
    return { id: created.id };
  });

export type SaveSlaPolicyInputType = NonNullable<Parameters<typeof saveSlaPolicy>[0]>['data'];
