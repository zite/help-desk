import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query';
import { useAuth } from 'zitejs/auth';
import { getArticleBySlug, type GetArticleBySlugOutputType } from '../functions/getArticleBySlug.functions';
import { getCategory, type GetCategoryOutputType } from '../functions/getCategory.functions';
import { getHelpCenter, type GetHelpCenterOutputType } from '../functions/getHelpCenter.functions';
import { getMyRequest, type GetMyRequestOutputType } from '../functions/getMyRequest.functions';
import { listMyRequests, type ListMyRequestsOutputType } from '../functions/listMyRequests.functions';
import { searchArticles, type SearchArticlesOutputType } from '../functions/searchArticles.functions';

export type HelpCenterData = GetHelpCenterOutputType;
export type Settings = HelpCenterData['settings'];
export type CategorySummary = HelpCenterData['categories'][number];
export type ArticleSummary = HelpCenterData['popular'][number];
export type CategoryData = GetCategoryOutputType;
export type ArticleData = GetArticleBySlugOutputType;
export type SearchData = SearchArticlesOutputType;
export type RequestRow = ListMyRequestsOutputType['requests'][number];
export type RequestStatus = RequestRow['status'];
export type RequestDetail = GetMyRequestOutputType['request'];
export type RequestMessage = RequestDetail['messages'][number] & { pending?: boolean };

/** What the request page reads. A temp request carries where it landed, or why it failed. */
export type RequestCache = { request: RequestDetail & { messages: RequestMessage[] }; realId?: string; failed?: string };
export type RequestsCache = { requests: RequestRow[] };

export const qk = {
  helpCenter: ['help-center'] as const,
  category: (slug: string) => ['category', slug] as const,
  article: (slug: string) => ['article', slug] as const,
  search: (q: string, limit: number) => ['search', q, limit] as const,
  requests: ['requests'] as const,
  request: (id: string) => ['request', id] as const,
};

export const isTemp = (id: string | undefined) => Boolean(id?.startsWith('tmp-'));

// The public reads, shared by the hooks below and the routes' loaders that start them on hover.
export const helpCenterQuery = () => queryOptions({ queryKey: qk.helpCenter, queryFn: () => getHelpCenter({ data: {} }), staleTime: 60_000 });
export const categoryQuery = (slug: string) => queryOptions({ queryKey: qk.category(slug), queryFn: () => getCategory({ data: { slug } }), staleTime: 60_000 });
export const articleQuery = (slug: string) => queryOptions({ queryKey: qk.article(slug), queryFn: () => getArticleBySlug({ data: { slug } }), staleTime: 60_000 });
export const searchQuery = (q: string, limit: number) => {
  const term = q.trim();
  return queryOptions({ queryKey: qk.search(term, limit), queryFn: () => searchArticles({ data: { q: term, limit } }), staleTime: 60_000 });
};

export function useHelpCenter() {
  return useQuery(helpCenterQuery());
}

export function useCategory(slug: string) {
  return useQuery({ ...categoryQuery(slug), enabled: Boolean(slug) });
}

export function useArticle(slug: string) {
  return useQuery({ ...articleQuery(slug), enabled: Boolean(slug) });
}

export function useArticleSearch(q: string, limit = 10) {
  return useQuery({ ...searchQuery(q, limit), enabled: q.trim().length >= 2, placeholderData: keepPreviousData });
}

export function useMyRequests() {
  const { user } = useAuth();
  return useQuery<RequestsCache>({
    queryKey: qk.requests,
    queryFn: () => listMyRequests({ data: {} }),
    enabled: Boolean(user),
    staleTime: 15_000,
    refetchInterval: 60_000,
  });
}

export function useMyRequest(id: string) {
  const { user } = useAuth();
  return useQuery<RequestCache>({
    queryKey: qk.request(id),
    queryFn: () => getMyRequest({ data: { id } }),
    enabled: Boolean(user) && Boolean(id) && !isTemp(id),
    staleTime: 10_000,
    refetchInterval: 30_000,
    retry: (count, error) => !/not found|404/i.test(error.message) && count < 2,
  });
}

export function displayNumber(n: number) {
  return `#${1000 + n}`;
}
