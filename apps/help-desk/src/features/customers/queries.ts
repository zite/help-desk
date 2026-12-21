import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient, type QueryKey } from '@tanstack/react-query';
import { toast } from 'sonner';
import { deleteCustomer } from '../../functions/deleteCustomer.functions';
import { deleteOrganization } from '../../functions/deleteOrganization.functions';
import { getCustomer, type GetCustomerOutputType } from '../../functions/getCustomer.functions';
import { getOrganization, type GetOrganizationOutputType } from '../../functions/getOrganization.functions';
import { listCustomers, type ListCustomersOutputType } from '../../functions/listCustomers.functions';
import { listOrganizations, type ListOrganizationsOutputType } from '../../functions/listOrganizations.functions';
import { saveCustomer, type SaveCustomerInputType } from '../../functions/saveCustomer.functions';
import { saveOrganization, type SaveOrganizationInputType } from '../../functions/saveOrganization.functions';
import { errorMessage } from '../../lib/errors';

export type CustomerRow = ListCustomersOutputType['customers'][number];
export type OrganizationRow = ListOrganizationsOutputType['organizations'][number];
export type CustomerPatch = Omit<SaveCustomerInputType, 'id'>;
export type OrganizationPatch = Omit<SaveOrganizationInputType, 'id'>;

export const customerKeys = {
  customersAll: ['customers'] as const,
  customers: (search: string) => ['customers', search] as const,
  organizationsAll: ['organizations'] as const,
  organizations: (search: string) => ['organizations', search] as const,
  customer: (id: string) => ['customer', id] as const,
  organization: (id: string) => ['organization', id] as const,
  organizationAll: ['organization'] as const,
};

export function useCustomers(search: string) {
  return useQuery({
    queryKey: customerKeys.customers(search),
    queryFn: () => listCustomers({ data: { search: search || undefined } }),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}

export function useOrganizations(search = '') {
  return useQuery({
    queryKey: customerKeys.organizations(search),
    queryFn: () => listOrganizations({ data: { search: search || undefined } }),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useCustomer(id: string | undefined) {
  return useQuery({
    queryKey: customerKeys.customer(id ?? ''),
    queryFn: () => getCustomer({ data: { id: id! } }),
    enabled: Boolean(id) && !id?.startsWith('tmp-'),
    staleTime: 15_000,
  });
}

export function useOrganization(id: string | undefined) {
  return useQuery({
    queryKey: customerKeys.organization(id ?? ''),
    queryFn: () => getOrganization({ data: { id: id! } }),
    enabled: Boolean(id) && !id?.startsWith('tmp-'),
    staleTime: 15_000,
  });
}

/* ------------------------------------------------------------- cache helpers */

type Snapshot = [QueryKey, unknown][];

async function take(qc: QueryClient, keys: QueryKey[]): Promise<Snapshot> {
  await Promise.all(keys.map(k => qc.cancelQueries({ queryKey: k })));
  return keys.flatMap(k => qc.getQueriesData({ queryKey: k }));
}

function restore(qc: QueryClient, snap: Snapshot | undefined) {
  for (const [key, data] of snap ?? []) qc.setQueryData(key, data);
}

function findOrganization(qc: QueryClient, id: string | null | undefined): OrganizationRow | undefined {
  if (!id) return undefined;
  for (const [, data] of qc.getQueriesData<ListOrganizationsOutputType>({ queryKey: customerKeys.organizationsAll })) {
    const hit = data?.organizations.find(o => o.id === id);
    if (hit) return hit;
  }
  return qc.getQueryData<GetOrganizationOutputType>(customerKeys.organization(id))?.organization;
}

function patchCustomerRow(qc: QueryClient, row: CustomerRow, patch: CustomerPatch): CustomerRow {
  const next: CustomerRow = { ...row };
  if (patch.name !== undefined) next.name = patch.name;
  if (patch.email !== undefined) next.email = patch.email;
  if (patch.phone !== undefined) next.phone = patch.phone;
  if (patch.title !== undefined) next.title = patch.title;
  if (patch.location !== undefined) next.location = patch.location;
  if (patch.notes !== undefined) next.notes = patch.notes;
  if (patch.organizationId !== undefined) {
    const org = findOrganization(qc, patch.organizationId);
    next.organizationId = patch.organizationId;
    next.organizationName = org?.name ?? null;
    next.tier = org?.tier ?? null;
  }
  return next;
}

function mapCustomerEverywhere(qc: QueryClient, id: string, fn: (row: CustomerRow) => CustomerRow) {
  qc.setQueriesData<ListCustomersOutputType>({ queryKey: customerKeys.customersAll }, d =>
    d ? { ...d, customers: d.customers.map(c => (c.id === id ? fn(c) : c)) } : d,
  );
  qc.setQueryData<GetCustomerOutputType>(customerKeys.customer(id), d => (d ? { ...d, customer: fn(d.customer) } : d));
  qc.setQueriesData<GetOrganizationOutputType>({ queryKey: customerKeys.organizationAll }, d =>
    d ? { ...d, people: d.people.map(p => (p.id === id ? fn(p) : p)) } : d,
  );
}

function mapOrganizationEverywhere(qc: QueryClient, id: string, fn: (row: OrganizationRow) => OrganizationRow) {
  qc.setQueriesData<ListOrganizationsOutputType>({ queryKey: customerKeys.organizationsAll }, d =>
    d ? { ...d, organizations: d.organizations.map(o => (o.id === id ? fn(o) : o)) } : d,
  );
  qc.setQueryData<GetOrganizationOutputType>(customerKeys.organization(id), d => (d ? { ...d, organization: fn(d.organization) } : d));
}

const CUSTOMER_CACHES: QueryKey[] = [customerKeys.customersAll, ['customer'], customerKeys.organizationAll, customerKeys.organizationsAll];

function invalidateCustomerCaches(qc: QueryClient) {
  for (const k of CUSTOMER_CACHES) void qc.invalidateQueries({ queryKey: k });
  void qc.invalidateQueries({ queryKey: ['customer-search'] });
}

/* ------------------------------------------------------------------ writes */

export function useUpdateCustomer(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: CustomerPatch) => saveCustomer({ data: { id, ...patch } }),
    onMutate: async patch => {
      const snap = await take(qc, CUSTOMER_CACHES);
      mapCustomerEverywhere(qc, id, row => patchCustomerRow(qc, row, patch));
      return { snap };
    },
    onError: (e, _patch, ctx) => {
      restore(qc, ctx?.snap);
      toast.error(errorMessage(e, 'Couldn’t save the customer'));
    },
    onSuccess: res => mapCustomerEverywhere(qc, id, () => res.customer),
    onSettled: () => invalidateCustomerCaches(qc),
  });
}

export function useCreateCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CustomerPatch & { tmpId: string }) => {
      const { tmpId: _tmp, ...rest } = input;
      return saveCustomer({ data: rest ?? {} });
    },
    onMutate: async input => {
      const snap = await take(qc, CUSTOMER_CACHES);
      const base: CustomerRow = {
        id: input.tmpId,
        name: input.name ?? '',
        email: input.email ?? '',
        organizationId: null,
        organizationName: null,
        tier: null,
        phone: '',
        title: '',
        location: '',
        notes: '',
        createdAt: new Date().toISOString(),
        openTickets: 0,
        totalTickets: 0,
        lastContactedAt: null,
      };
      const row = patchCustomerRow(qc, base, input);
      qc.setQueriesData<ListCustomersOutputType>({ queryKey: customerKeys.customersAll }, d => (d ? { ...d, customers: [row, ...d.customers] } : d));
      if (row.organizationId) {
        qc.setQueryData<GetOrganizationOutputType>(customerKeys.organization(row.organizationId), d =>
          d ? { ...d, people: [row, ...d.people], organization: { ...d.organization, people: d.organization.people + 1 } } : d,
        );
      }
      return { snap };
    },
    onError: (e, _input, ctx) => {
      restore(qc, ctx?.snap);
      toast.error(errorMessage(e, 'Couldn’t add the customer'));
    },
    onSuccess: (res, input) => mapCustomerEverywhere(qc, input.tmpId, () => res.customer),
    onSettled: () => invalidateCustomerCaches(qc),
  });
}

export function useDeleteCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCustomer({ data: { id } }),
    onMutate: async id => {
      const snap = await take(qc, CUSTOMER_CACHES);
      qc.setQueriesData<ListCustomersOutputType>({ queryKey: customerKeys.customersAll }, d => (d ? { ...d, customers: d.customers.filter(c => c.id !== id) } : d));
      qc.setQueriesData<GetOrganizationOutputType>({ queryKey: customerKeys.organizationAll }, d =>
        d ? { ...d, people: d.people.filter(p => p.id !== id) } : d,
      );
      return { snap };
    },
    onError: (e, _id, ctx) => {
      restore(qc, ctx?.snap);
      toast.error(errorMessage(e, 'Couldn’t delete the customer'));
    },
    onSettled: () => invalidateCustomerCaches(qc),
  });
}

function patchOrganizationRow(row: OrganizationRow, patch: OrganizationPatch): OrganizationRow {
  const next: OrganizationRow = { ...row };
  if (patch.name !== undefined) next.name = patch.name;
  if (patch.domain !== undefined) next.domain = patch.domain;
  if (patch.tier !== undefined) next.tier = patch.tier;
  if (patch.notes !== undefined) next.notes = patch.notes;
  return next;
}

/** Org name and tier also show on customer rows, so those follow along. */
function syncPeople(qc: QueryClient, org: OrganizationRow) {
  qc.setQueriesData<ListCustomersOutputType>({ queryKey: customerKeys.customersAll }, d =>
    d ? { ...d, customers: d.customers.map(c => (c.organizationId === org.id ? { ...c, organizationName: org.name, tier: org.tier } : c)) } : d,
  );
}

export function useUpdateOrganization(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: OrganizationPatch) => saveOrganization({ data: { id, ...patch } }),
    onMutate: async patch => {
      const snap = await take(qc, CUSTOMER_CACHES);
      mapOrganizationEverywhere(qc, id, row => {
        const next = patchOrganizationRow(row, patch);
        syncPeople(qc, next);
        return next;
      });
      return { snap };
    },
    onError: (e, _patch, ctx) => {
      restore(qc, ctx?.snap);
      toast.error(errorMessage(e, 'Couldn’t save the organization'));
    },
    onSuccess: res => mapOrganizationEverywhere(qc, id, () => res.organization),
    onSettled: () => invalidateCustomerCaches(qc),
  });
}

export function useCreateOrganization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: OrganizationPatch & { tmpId: string }) => {
      const { tmpId: _tmp, ...rest } = input;
      return saveOrganization({ data: rest ?? {} });
    },
    onMutate: async input => {
      const snap = await take(qc, CUSTOMER_CACHES);
      const row = patchOrganizationRow(
        { id: input.tmpId, name: '', domain: '', tier: 'Standard', notes: '', people: 0, openTickets: 0, totalTickets: 0, lastContactedAt: null },
        input,
      );
      qc.setQueriesData<ListOrganizationsOutputType>({ queryKey: customerKeys.organizationsAll }, d =>
        d ? { ...d, organizations: [...d.organizations, row].sort((a, b) => a.name.localeCompare(b.name)) } : d,
      );
      return { snap };
    },
    onError: (e, _input, ctx) => {
      restore(qc, ctx?.snap);
      toast.error(errorMessage(e, 'Couldn’t add the organization'));
    },
    onSuccess: (res, input) => mapOrganizationEverywhere(qc, input.tmpId, () => res.organization),
    onSettled: () => invalidateCustomerCaches(qc),
  });
}

export function useDeleteOrganization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteOrganization({ data: { id } }),
    onMutate: async id => {
      const snap = await take(qc, CUSTOMER_CACHES);
      qc.setQueriesData<ListOrganizationsOutputType>({ queryKey: customerKeys.organizationsAll }, d =>
        d ? { ...d, organizations: d.organizations.filter(o => o.id !== id) } : d,
      );
      return { snap };
    },
    onError: (e, _id, ctx) => {
      restore(qc, ctx?.snap);
      toast.error(errorMessage(e, 'Couldn’t delete the organization'));
    },
    onSettled: () => invalidateCustomerCaches(qc),
  });
}

export function tmpId() {
  return `tmp-${Math.random().toString(36).slice(2, 10)}`;
}
