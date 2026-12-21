import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { assertAdmin } from '../server/agents';

export const saveSettings = signedInFn({
  method: 'POST',
  description: 'Change desk-wide settings: company name, Help Center title and tagline, support email, CSAT survey and auto-close',
})
  .validator(z.object({
    companyName: z.string().trim().min(1, 'Add a company name').max(120).optional(),
    helpCenterTitle: z.string().trim().min(1, 'Add a Help Center title').max(120).optional(),
    tagline: z.string().trim().max(240).optional(),
    supportEmail: z.union([z.literal(''), z.string().trim().email('Enter a valid email address')]).optional(),
    csatEnabled: z.boolean().optional(),
    autoCloseDays: z.number().int().min(1, 'Use at least 1 day').max(90, 'Use 90 days or fewer').optional(),
  }))
  .handler(async ({ data: input, context }) => {
    await assertAdmin(context);
    const { records } = await zite.settings.findAll({ limit: 1 });
    const existing = records[0];
    if (existing) {
      await zite.settings.update({ id: existing.id, record: input });
      return { id: existing.id };
    }
    const created = await zite.settings.create({
      record: {
        companyName: input.companyName ?? 'Your company',
        helpCenterTitle: input.helpCenterTitle ?? 'Help Center',
        tagline: input.tagline ?? '',
        supportEmail: input.supportEmail ?? '',
        csatEnabled: input.csatEnabled ?? true,
        autoCloseDays: input.autoCloseDays ?? 4,
      },
    });
    return { id: created.id };
  });

export type SaveSettingsInputType = NonNullable<Parameters<typeof saveSettings>[0]>['data'];
