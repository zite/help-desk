import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { customerListRowSchema, queryCustomers } from '../server/customers';

export const listCustomers = signedInFn({
  method: 'POST',
  description: 'List customers with their organization, ticket counts and last contact, optionally searched',
})
  .validator(z.object({ search: z.string().max(200).optional(), organizationId: z.string().optional() }))
  .handler(async ({ data: input }) => {
    const customers = await queryCustomers({ search: input.search, organizationId: input.organizationId });
    return { customers };
  });

export type ListCustomersOutputType = Awaited<ReturnType<typeof listCustomers>>;
