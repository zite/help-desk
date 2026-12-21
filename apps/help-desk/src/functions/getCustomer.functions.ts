import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { csatFor, csatSummarySchema, customerListRowSchema, queryCustomers } from '../server/customers';

export const getCustomer = signedInFn({
  method: 'POST',
  description: 'One customer with their organization, ticket counts and CSAT summary',
})
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data: input }) => {
    const [customer] = await queryCustomers({ id: input.id, limit: 1 });
    if (!customer) throw new ZiteError('Customer not found', 'NOT_FOUND');
    return { customer, csat: await csatFor({ customerId: input.id }) };
  });

export type GetCustomerOutputType = Awaited<ReturnType<typeof getCustomer>>;
