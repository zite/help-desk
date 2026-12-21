import { useMutation, useQueryClient, type QueryClient, type QueryKey } from '@tanstack/react-query';
import { toast } from 'sonner';
import { bulkUpdateTickets } from '../functions/bulkUpdateTickets.functions';
import { createTicket, type CreateTicketInputType } from '../functions/createTicket.functions';
import { replyToTicket } from '../functions/replyToTicket.functions';
import { updateTicket } from '../functions/updateTicket.functions';
import { type ListTicketsOutputType } from '../functions/listTickets.functions';
import { OPEN_STATUSES } from './constants';
import { errorMessage } from './errors';
import { qk } from './queries';
import { isAtRisk } from './sla';
import type { Message, TicketDetail, TicketPatch, TicketRow, Workspace } from './types';

/* ------------------------------------------------------------------ helpers */

const BUILT_IN = ['mine', 'unassigned', 'open', 'risk', 'pending', 'snoozed', 'solved', 'all'];

function isSnoozed(t: TicketRow) {
  return Boolean(t.snoozedUntil && new Date(t.snoozedUntil).getTime() > Date.now());
}

/**
 * Whether a ticket belongs in a queue, mirroring the server's SQL. `null` means
 * "can't tell from here" (saved views): leave the row and let the refetch decide.
 */
export function belongsIn(queue: string, t: TicketRow, meId: string): boolean | null {
  const open = (OPEN_STATUSES as string[]).includes(t.status);
  const snoozed = isSnoozed(t);
  switch (queue) {
    case 'mine':
      return t.assigneeId === meId && open && !snoozed;
    case 'unassigned':
      return !t.assigneeId && (t.status === 'New' || t.status === 'Open') && !snoozed;
    case 'open':
      return open && !snoozed;
    case 'risk':
      return isAtRisk(t);
    case 'pending':
      return t.status === 'Pending' && !snoozed;
    case 'snoozed':
      return snoozed && open;
    case 'solved':
      return t.status === 'Solved' || t.status === 'Closed';
    case 'all':
      return true;
  }
  if (queue.startsWith('team-')) return t.teamId === queue.slice(5) && open && !snoozed;
  return null;
}

export function applyPatch(t: TicketRow, patch: TicketPatch, meId: string): TicketRow {
  const next: TicketRow = { ...t };
  if (patch.status !== undefined) {
    next.status = patch.status;
    if (patch.status === 'Solved' || patch.status === 'Closed') {
      next.solvedAt = t.solvedAt ?? new Date().toISOString();
      next.awaitingAgent = false;
      next.snoozedUntil = null;
    }
  }
  if (patch.priority !== undefined) next.priority = patch.priority;
  if (patch.assigneeId !== undefined) {
    next.assigneeId = patch.assigneeId;
    if (patch.assigneeId && t.status === 'New' && patch.status === undefined) next.status = 'Open';
  }
  if (patch.teamId !== undefined) next.teamId = patch.teamId;
  if (patch.tags !== undefined) next.tags = [...new Set(patch.tags)];
  if (patch.addTags) next.tags = [...new Set([...next.tags, ...patch.addTags])];
  if (patch.snoozedUntil !== undefined) next.snoozedUntil = patch.snoozedUntil;
  if (patch.subject !== undefined) next.subject = patch.subject;
  void meId;
  return next;
}

type Snapshot = [QueryKey, unknown][];

function snapshot(qc: QueryClient, keys: QueryKey[]): Snapshot {
  return keys.flatMap(k => qc.getQueriesData({ queryKey: k }));
}

function restore(qc: QueryClient, snap: Snapshot) {
  for (const [key, data] of snap) qc.setQueryData(key, data);
}

/**
 * Patch a ticket everywhere it's shown: every list (dropping it from queues it
 * no longer belongs in), its detail, and the queue counts.
 */
function patchEverywhere(qc: QueryClient, ids: string[], patch: TicketPatch, meId: string) {
  const idSet = new Set(ids);
  const before = new Map<string, TicketRow>();
  const after = new Map<string, TicketRow>();

  for (const [key, data] of qc.getQueriesData<ListTicketsOutputType>({ queryKey: qk.ticketsAll })) {
    if (!data) continue;
    const queue = String(key[1]);
    let changed = false;
    const tickets: TicketRow[] = [];
    for (const t of data.tickets) {
      if (!idSet.has(t.id)) {
        tickets.push(t);
        continue;
      }
      const next = applyPatch(t, patch, meId);
      before.set(t.id, t);
      after.set(t.id, next);
      changed = true;
      // Scoped lists (a customer's history) keep every ticket.
      if (queue === 'scoped' || belongsIn(queue, next, meId) !== false) tickets.push(next);
    }
    if (changed) qc.setQueryData(key, { ...data, tickets });
  }

  for (const id of ids) {
    qc.setQueryData<TicketDetail>(qk.ticket(id), d => {
      if (!d) return d;
      if (!before.has(id)) before.set(id, d.ticket);
      const next = applyPatch(d.ticket, patch, meId);
      after.set(id, next);
      return { ...d, ticket: next };
    });
  }

  qc.setQueryData<Workspace>(qk.bootstrap, w => {
    if (!w) return w;
    const counts = { ...w.counts };
    for (const [id, prev] of before) {
      const next = after.get(id);
      if (!next) continue;
      for (const q of [...BUILT_IN, ...Object.keys(counts).filter(k => k.startsWith('team-'))]) {
        if (!(q in counts)) continue;
        const was = belongsIn(q, prev, meId);
        const now = belongsIn(q, next, meId);
        if (was === true && now === false) counts[q] = Math.max(0, counts[q] - 1);
        if (was === false && now === true) counts[q] = counts[q] + 1;
      }
    }
    return { ...w, counts };
  });
}

function settle(qc: QueryClient, ids: string[]) {
  qc.invalidateQueries({ queryKey: qk.ticketsAll });
  qc.invalidateQueries({ queryKey: qk.bootstrap });
  for (const id of ids) qc.invalidateQueries({ queryKey: qk.ticket(id) });
}

const KEYS = (ids: string[]): QueryKey[] => [qk.ticketsAll, qk.bootstrap, ...ids.map(id => qk.ticket(id))];

/* --------------------------------------------------------------- mutations */

export function useTicketActions(meId: string) {
  const qc = useQueryClient();

  const update = useMutation({
    mutationFn: (vars: { id: string; patch: TicketPatch }) => updateTicket({ data: vars ?? {} }),
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: qk.ticketsAll });
      await qc.cancelQueries({ queryKey: qk.ticket(id) });
      const snap = snapshot(qc, KEYS([id]));
      patchEverywhere(qc, [id], patch, meId);
      return { snap };
    },
    onError: (e, _v, ctx) => {
      if (ctx) restore(qc, ctx.snap);
      toast.error(errorMessage(e, 'Couldn’t update the ticket'));
    },
    onSettled: (_d, _e, v) => settle(qc, [v.id]),
  });

  const bulk = useMutation({
    mutationFn: (vars: { ids: string[]; patch: TicketPatch }) => bulkUpdateTickets({ data: vars ?? {} }),
    onMutate: async ({ ids, patch }) => {
      await qc.cancelQueries({ queryKey: qk.ticketsAll });
      const snap = snapshot(qc, KEYS(ids));
      patchEverywhere(qc, ids, patch, meId);
      return { snap };
    },
    onError: (e, _v, ctx) => {
      if (ctx) restore(qc, ctx.snap);
      toast.error(errorMessage(e, 'Couldn’t update those tickets'));
    },
    onSettled: (_d, _e, v) => settle(qc, v.ids),
  });

  return {
    patch: (id: string, patch: TicketPatch) => update.mutate({ id, patch }),
    patchMany: (ids: string[], patch: TicketPatch) => bulk.mutate({ ids, patch }),
  };
}

let tempSeq = 0;

export function useReply(me: { id: string; name: string; signature: string }) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { ticketId: string; body: string; kind: 'Reply' | 'Note'; patch?: TicketPatch; macroId?: string }) => replyToTicket({ data: vars ?? {} }),
    onMutate: async vars => {
      await qc.cancelQueries({ queryKey: qk.ticket(vars.ticketId) });
      const snap = snapshot(qc, KEYS([vars.ticketId]));
      const now = new Date().toISOString();
      const tempId = `tmp-${++tempSeq}`;
      const body = vars.kind === 'Reply' && me.signature ? `${vars.body}\n\n${me.signature}` : vars.body;
      const message: Message & { pending?: boolean } = {
        id: tempId,
        ticketId: vars.ticketId,
        body,
        kind: vars.kind,
        authorType: 'Agent',
        authorId: me.id,
        authorName: me.name,
        sentAt: now,
        pending: true,
      };
      qc.setQueryData<TicketDetail>(qk.ticket(vars.ticketId), d => (d ? { ...d, messages: [...d.messages, message] } : d));

      if (vars.kind === 'Reply') {
        const patch: TicketPatch = { ...(vars.patch ?? {}) };
        const current = qc.getQueryData<TicketDetail>(qk.ticket(vars.ticketId))?.ticket;
        if (patch.status === undefined && current?.status !== 'Solved') patch.status = 'Pending';
        if (current && !current.assigneeId && patch.assigneeId === undefined) patch.assigneeId = me.id;
        patchEverywhere(qc, [vars.ticketId], patch, me.id);
        const preview = vars.body.replace(/\s+/g, ' ').slice(0, 180);
        const touch = (t: TicketRow): TicketRow =>
          t.id === vars.ticketId ? { ...t, preview, lastMessageAt: now, awaitingAgent: false, firstResponseAt: t.firstResponseAt ?? now } : t;
        for (const [key, data] of qc.getQueriesData<ListTicketsOutputType>({ queryKey: qk.ticketsAll })) {
          if (data) qc.setQueryData(key, { ...data, tickets: data.tickets.map(touch) });
        }
        qc.setQueryData<TicketDetail>(qk.ticket(vars.ticketId), d => (d ? { ...d, ticket: touch(d.ticket) } : d));
      } else if (vars.patch) {
        patchEverywhere(qc, [vars.ticketId], vars.patch, me.id);
      }
      return { snap, tempId };
    },
    onSuccess: (res, vars, ctx) => {
      qc.setQueryData<TicketDetail>(qk.ticket(vars.ticketId), d =>
        d ? { ...d, messages: d.messages.map(m => (m.id === ctx?.tempId ? res.message : m)), ticket: res.ticket ?? d.ticket } : d,
      );
    },
    onError: (e, _v, ctx) => {
      if (ctx) restore(qc, ctx.snap);
      toast.error(errorMessage(e, 'Couldn’t send that. Your text is still in the composer.'));
    },
    onSettled: (_d, _e, v) => settle(qc, [v.ticketId]),
  });
}

export function useCreateTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: CreateTicketInputType) => createTicket({ data: vars ?? {} }),
    onSuccess: res => {
      qc.setQueryData<TicketDetail>(qk.ticket(res.ticket.id), {
        ticket: res.ticket,
        messages: [],
        customer: null,
        organization: null,
        otherTickets: [],
        csatComment: '',
      });
    },
    onError: e => toast.error(errorMessage(e, 'Couldn’t create the ticket')),
    onSettled: (res) => {
      qc.invalidateQueries({ queryKey: qk.ticketsAll });
      qc.invalidateQueries({ queryKey: qk.bootstrap });
      if (res) qc.invalidateQueries({ queryKey: qk.ticket(res.ticket.id) });
    },
  });
}
