import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe } from '../server/agents';
import { organizationListRowSchema, queryOrganizations, TIER_VALUES } from '../server/customers';

export const saveOrganization = signedInFn({
  method: 'POST',
  description: 'Create an organization (no id) or update some of its fields (with id)',
})
  .validator(z.object({
    id: z.string().optional(),
    name: z.string().trim().min(1, 'Add a name').max(200).optional(),
    domain: z
      .string()
      .trim()
      .toLowerCase()
      .max(253)
      .transform(d => d.replace(/^https?:\/\//, '').replace(/\/.*$/, ''))
      .optional(),
    tier: z.enum(TIER_VALUES).optional(),
    notes: z.string().max(10_000).optional(),
  }))
  .handler(async ({ data: input, context }) => {
    await getMe(context);
    const { id, ...fields } = input;
    let savedId: string;
    if (id) {
      const existing = await zite.organizations.findOne({ id });
      if (!existing) throw new ZiteError('Organization not found', 'NOT_FOUND');
      const record: Record<string, string> = {};
      for (const [k, v] of Object.entries(fields)) if (v !== undefined) record[k] = v;
      if (Object.keys(record).length) await zite.organizations.update({ id, record });
      savedId = id;
    } else {
      if (!fields.name) throw new ZiteError('An organization needs a name', 'BAD_REQUEST');
      const created = await zite.organizations.create({
        record: { name: fields.name, domain: fields.domain ?? '', tier: fields.tier ?? 'Standard', notes: fields.notes ?? '' },
      });
      savedId = created.id;
    }
    const [organization] = await queryOrganizations({ id: savedId });
    if (!organization) throw new ZiteError('Organization not found', 'NOT_FOUND');
    return { organization };
  });

export type SaveOrganizationInputType = NonNullable<Parameters<typeof saveOrganization>[0]>['data'];
