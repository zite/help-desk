import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { csatFor, csatSummarySchema, customerListRowSchema, organizationListRowSchema, queryCustomers, queryOrganizations } from '../server/customers';

export const getOrganization = signedInFn({
  method: 'POST',
  description: 'One organization with its people (and their ticket counts) and a CSAT summary',
})
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data: input }) => {
    const [organization] = await queryOrganizations({ id: input.id });
    if (!organization) throw new ZiteError('Organization not found', 'NOT_FOUND');
    const [people, csat] = await Promise.all([queryCustomers({ organizationId: input.id }), csatFor({ organizationId: input.id })]);
    return { organization, people, csat };
  });

export type GetOrganizationOutputType = Awaited<ReturnType<typeof getOrganization>>;
