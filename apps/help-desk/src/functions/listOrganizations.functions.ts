import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { organizationListRowSchema, queryOrganizations } from '../server/customers';

export const listOrganizations = signedInFn({
  method: 'POST',
  description: 'List organizations with people and ticket counts, optionally searched',
})
  .validator(z.object({ search: z.string().max(200).optional() }))
  .handler(async ({ data: input }) => ({ organizations: await queryOrganizations({ search: input.search }) }));

export type ListOrganizationsOutputType = Awaited<ReturnType<typeof listOrganizations>>;
