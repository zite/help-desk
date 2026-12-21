import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createRequest } from '../functions/createRequest.functions';
import { rateMyRequest } from '../functions/rateMyRequest.functions';
import { replyToMyRequest } from '../functions/replyToMyRequest.functions';
import { voteArticle } from '../functions/voteArticle.functions';
import { errorMessage } from './errors';
import { qk, type RequestCache, type RequestDetail, type RequestRow, type RequestsCache, type RequestStatus } from './queries';

export type Topic = 'billing' | 'technical' | 'howto' | 'other';
export type RequestDraft = { subject: string; body: string; topic: Topic };

const DRAFT_KEY = 'help-center:request-draft';

export function loadDraft(): RequestDraft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as RequestDraft) : null;
  } catch {
    return null;
  }
}

export function saveDraft(draft: RequestDraft | null) {
  try {
    if (draft) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    else sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // Private mode: the draft just isn't kept.
  }
}

function rowOf(r: RequestDetail): RequestRow {
  return { id: r.id, number: r.number, subject: r.subject, status: r.status, openedAt: r.openedAt, lastMessageAt: r.lastMessageAt };
}

function upsertRow(qc: QueryClient, row: RequestRow, replaceId?: string) {
  qc.setQueryData<RequestsCache>(qk.requests, prev => {
    if (!prev) return prev;
    const rest = prev.requests.filter(r => r.id !== row.id && r.id !== replaceId);
    return { requests: [row, ...rest] };
  });
}

/**
 * Submits outside any component, so it keeps going after the form unmounts.
 * The request page is already showing the temp copy; it follows `realId` once the server answers.
 */
export function submitRequest(qc: QueryClient, draft: RequestDraft, me: { name: string }) {
  const tmpId = `tmp-${Date.now().toString(36)}`;
  const now = new Date().toISOString();
  const optimistic: RequestCache = {
    request: {
      id: tmpId,
      number: 0,
      subject: draft.subject.trim(),
      status: 'Received',
      openedAt: now,
      lastMessageAt: now,
      messages: [{ id: `${tmpId}-m`, body: draft.body.trim(), from: 'Customer', authorName: me.name, sentAt: now, pending: true }],
      csat: { enabled: false, rating: null, comment: null },
    },
  };
  qc.setQueryData(qk.request(tmpId), optimistic);
  upsertRow(qc, rowOf(optimistic.request));

  createRequest({ data: { subject: draft.subject.trim(), body: draft.body.trim(), topic: draft.topic } })
    .then(({ request }) => {
      saveDraft(null);
      qc.setQueryData<RequestCache>(qk.request(request.id), { request });
      qc.setQueryData<RequestCache>(qk.request(tmpId), { request, realId: request.id });
      upsertRow(qc, rowOf(request), tmpId);
      void qc.invalidateQueries({ queryKey: qk.requests });
    })
    .catch((e: unknown) => {
      const message = errorMessage(e, 'Couldn’t send your request');
      qc.setQueryData<RequestCache>(qk.request(tmpId), prev => (prev ? { ...prev, failed: message } : prev));
      qc.setQueryData<RequestsCache>(qk.requests, prev => (prev ? { requests: prev.requests.filter(r => r.id !== tmpId) } : prev));
      toast.error(message);
    });

  return tmpId;
}

export function useReplyToRequest(id: string, me: { name: string }) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => replyToMyRequest({ data: { id, body } }),
    onMutate: async (body: string) => {
      await qc.cancelQueries({ queryKey: qk.request(id) });
      const prev = qc.getQueryData<RequestCache>(qk.request(id));
      if (prev) {
        const now = new Date().toISOString();
        const status: RequestStatus = 'Awaiting our reply';
        qc.setQueryData<RequestCache>(qk.request(id), {
          ...prev,
          request: {
            ...prev.request,
            status,
            lastMessageAt: now,
            messages: [...prev.request.messages, { id: `tmp-${Date.now()}`, body, from: 'Customer', authorName: me.name, sentAt: now, pending: true }],
          },
        });
        upsertRow(qc, { ...rowOf(prev.request), status, lastMessageAt: now });
      }
      return { prev };
    },
    onError: (e, _body, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.request(id), ctx.prev);
      toast.error(errorMessage(e, 'Couldn’t send your reply'));
    },
    onSuccess: ({ request }) => {
      qc.setQueryData<RequestCache>(qk.request(id), { request });
      upsertRow(qc, rowOf(request));
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: qk.requests });
    },
  });
}

export function useRateRequest(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { rating: 'Good' | 'Bad'; comment?: string }) => rateMyRequest({ data: { id, ...v } }),
    onMutate: async v => {
      await qc.cancelQueries({ queryKey: qk.request(id) });
      const prev = qc.getQueryData<RequestCache>(qk.request(id));
      if (prev) {
        qc.setQueryData<RequestCache>(qk.request(id), {
          ...prev,
          request: { ...prev.request, csat: { ...prev.request.csat, rating: v.rating, comment: v.comment ?? prev.request.csat.comment } },
        });
      }
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.request(id), ctx.prev);
      toast.error(errorMessage(e, 'Couldn’t save your rating'));
    },
    onSuccess: ({ request }) => qc.setQueryData<RequestCache>(qk.request(id), { request }),
  });
}

const voteKey = (id: string) => `help-center:vote:${id}`;

export function storedVote(id: string): 'yes' | 'no' | null {
  try {
    const v = localStorage.getItem(voteKey(id));
    return v === 'yes' || v === 'no' ? v : null;
  } catch {
    return null;
  }
}

export function useVoteArticle(id: string, onRevert: () => void) {
  return useMutation({
    mutationFn: (helpful: boolean) => {
      try {
        localStorage.setItem(voteKey(id), helpful ? 'yes' : 'no');
      } catch {
        // Without storage the vote still counts; it just isn't remembered.
      }
      return voteArticle({ data: { id, helpful } });
    },
    onError: e => {
      try {
        localStorage.removeItem(voteKey(id));
      } catch {
        // Nothing stored to undo.
      }
      onRevert();
      toast.error(errorMessage(e, 'Couldn’t record your feedback'));
    },
  });
}
