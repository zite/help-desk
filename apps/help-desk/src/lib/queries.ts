import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { bootstrap } from '../functions/bootstrap.functions';
import { getTicket } from '../functions/getTicket.functions';
import { listTickets } from '../functions/listTickets.functions';
import { searchAll } from '../functions/searchAll.functions';
import { searchCustomers } from '../functions/searchCustomers.functions';
import type { SortKey } from './types';

/** One key factory, so every cache that shows a ticket can be found and patched. */
export const qk = {
  bootstrap: ['bootstrap'] as const,
  ticketsAll: ['tickets'] as const,
  tickets: (queue: string, search: string, sort: SortKey | undefined) => ['tickets', queue, search, sort ?? 'default'] as const,
  ticketsFor: (scope: { customerId?: string; organizationId?: string }) => ['tickets', 'scoped', scope.customerId ?? '', scope.organizationId ?? ''] as const,
  ticket: (id: string) => ['ticket', id] as const,
  search: (q: string) => ['search', q] as const,
  customerSearch: (q: string) => ['customer-search', q] as const,
};

export function useBootstrap() {
  return useQuery({ queryKey: qk.bootstrap, queryFn: () => bootstrap({ data: {} }), staleTime: 30_000, refetchInterval: 60_000 });
}

export function useTickets(queue: string, search: string, sort?: SortKey) {
  return useQuery({
    queryKey: qk.tickets(queue, search, sort),
    queryFn: () => listTickets({ data: { queue, search: search || undefined, sort } }),
    placeholderData: keepPreviousData,
    staleTime: 10_000,
    refetchInterval: 30_000,
  });
}

/** Tickets for one customer or organization, across every status. */
export function useScopedTickets(scope: { customerId?: string; organizationId?: string }) {
  return useQuery({
    queryKey: qk.ticketsFor(scope),
    queryFn: () => listTickets({ data: { queue: 'all', sort: 'recent', ...scope } }),
    enabled: Boolean(scope.customerId || scope.organizationId),
  });
}

export function useTicket(id: string | undefined) {
  return useQuery({
    queryKey: qk.ticket(id ?? ''),
    queryFn: () => getTicket({ data: { id: id! } }),
    enabled: Boolean(id) && !id?.startsWith('tmp-'),
    staleTime: 15_000,
    refetchInterval: 20_000,
  });
}

/** Warm a ticket before it's opened, so J/K and clicks feel instant. */
export function usePrefetchTicket() {
  const qc = useQueryClient();
  return useCallback(
    (id: string) => {
      if (!id || id.startsWith('tmp-')) return;
      qc.prefetchQuery({ queryKey: qk.ticket(id), queryFn: () => getTicket({ data: { id } }), staleTime: 15_000 });
    },
    [qc],
  );
}

export function useSearch(q: string) {
  return useQuery({ queryKey: qk.search(q), queryFn: () => searchAll({ data: { q } }), enabled: q.trim().length > 1, placeholderData: keepPreviousData });
}

export function useCustomerSearch(q: string, enabled = true) {
  return useQuery({ queryKey: qk.customerSearch(q), queryFn: () => searchCustomers({ data: { q } }), enabled, placeholderData: keepPreviousData });
}
