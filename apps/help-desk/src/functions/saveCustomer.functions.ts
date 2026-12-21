import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe } from '../server/agents';
import { customerListRowSchema, queryCustomers } from '../server/customers';

const field = z.string().trim().max(500);

export const saveCustomer = signedInFn({
  method: 'POST',
  description: 'Create a customer (no id) or update some of a customer’s fields (with id)',
})
  .validator(z.object({
    id: z.string().optional(),
    name: z.string().trim().min(1, 'Add a name').max(200).optional(),
    email: z.string().trim().toLowerCase().email('That email doesn’t look right').max(320).optional(),
    organizationId: z.string().nullable().optional(),
    phone: field.optional(),
    title: field.optional(),
    location: field.optional(),
    notes: z.string().max(10_000).optional(),
  }))
  .handler(async ({ data: input, context }) => {
    await getMe(context);
    const { id, ...fields } = input;

    if (fields.email) {
      const { rows } = await zite.sql({
        query: `SELECT id FROM "Customers" WHERE LOWER("email") = $1 AND ($2 = '' OR id::text <> $2) LIMIT 1`,
        params: [fields.email, id ?? ''],
      });
      if (rows[0]) throw new ZiteError('Another customer already uses that email', 'CONFLICT');
    }
    if (fields.organizationId) {
      const org = await zite.organizations.findOne({ id: fields.organizationId });
      if (!org) throw new ZiteError('That organization no longer exists', 'BAD_REQUEST');
    }

    let savedId: string;
    if (id) {
      const existing = await zite.customers.findOne({ id });
      if (!existing) throw new ZiteError('Customer not found', 'NOT_FOUND');
      const record: Record<string, string | null> = {};
      for (const [k, v] of Object.entries(fields)) if (v !== undefined) record[k] = v ?? '';
      if (Object.keys(record).length) await zite.customers.update({ id, record });
      savedId = id;
    } else {
      if (!fields.name || !fields.email) throw new ZiteError('A customer needs a name and an email', 'BAD_REQUEST');
      const created = await zite.customers.create({
        record: {
          name: fields.name,
          email: fields.email,
          organizationId: fields.organizationId ?? '',
          phone: fields.phone ?? '',
          title: fields.title ?? '',
          location: fields.location ?? '',
          notes: fields.notes ?? '',
        },
      });
      savedId = created.id;
    }

    const [customer] = await queryCustomers({ id: savedId, limit: 1 });
    if (!customer) throw new ZiteError('Customer not found', 'NOT_FOUND');
    return { customer };
  });

export type SaveCustomerInputType = NonNullable<Parameters<typeof saveCustomer>[0]>['data'];
