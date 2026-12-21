import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { deleteArticle } from '../../functions/deleteArticle.functions';
import { deleteCategory } from '../../functions/deleteCategory.functions';
import { getArticle, type GetArticleOutputType } from '../../functions/getArticle.functions';
import { listKnowledgeBase, type ListKnowledgeBaseOutputType } from '../../functions/listKnowledgeBase.functions';
import { reorderCategories } from '../../functions/reorderCategories.functions';
import { saveCategory } from '../../functions/saveCategory.functions';
import { errorMessage } from '../../lib/errors';

export type KnowledgeBase = ListKnowledgeBaseOutputType;
export type KbCategory = KnowledgeBase['categories'][number];
export type KbArticleSummary = KnowledgeBase['articles'][number];
export type KbArticle = GetArticleOutputType['article'];
export type ArticleStatus = KbArticleSummary['status'];

export const kbKeys = {
  all: ['kb'] as const,
  list: ['kb', 'list'] as const,
  article: (id: string) => ['kb', 'article', id] as const,
};

export function useKnowledgeBase() {
  return useQuery({ queryKey: kbKeys.list, queryFn: () => listKnowledgeBase({ data: {} }), staleTime: 20_000 });
}

export function useArticle(id: string | null | undefined) {
  return useQuery({
    queryKey: kbKeys.article(id ?? ''),
    queryFn: () => getArticle({ data: { id: id! } }),
    enabled: Boolean(id) && !id?.startsWith('tmp-'),
    staleTime: 30_000,
  });
}

/* ------------------------------------------------------------ cache edits */

export function patchListArticle(qc: QueryClient, id: string, patch: Partial<KbArticleSummary>) {
  qc.setQueryData<KnowledgeBase>(kbKeys.list, kb =>
    kb ? { ...kb, articles: kb.articles.map(a => (a.id === id ? { ...a, ...patch } : a)) } : kb,
  );
}

export function upsertListArticle(qc: QueryClient, row: KbArticleSummary) {
  qc.setQueryData<KnowledgeBase>(kbKeys.list, kb => {
    if (!kb) return kb;
    const exists = kb.articles.some(a => a.id === row.id);
    return { ...kb, articles: exists ? kb.articles.map(a => (a.id === row.id ? row : a)) : [row, ...kb.articles] };
  });
}

export function toSummary(a: KbArticle): KbArticleSummary {
  return {
    id: a.id,
    title: a.title,
    slug: a.slug,
    categoryId: a.categoryId,
    excerpt: a.excerpt,
    status: a.status,
    views: a.views,
    helpfulYes: a.helpfulYes,
    helpfulNo: a.helpfulNo,
    authorId: a.authorId,
    updatedAt: a.updatedAt,
  };
}

/* -------------------------------------------------------------- mutations */

export function useDeleteArticle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteArticle({ data: { id } }),
    onMutate: async id => {
      await qc.cancelQueries({ queryKey: kbKeys.list });
      const prev = qc.getQueryData<KnowledgeBase>(kbKeys.list);
      qc.setQueryData<KnowledgeBase>(kbKeys.list, kb => (kb ? { ...kb, articles: kb.articles.filter(a => a.id !== id) } : kb));
      return { prev };
    },
    onError: (e, _id, ctx) => {
      if (ctx?.prev) qc.setQueryData(kbKeys.list, ctx.prev);
      toast.error(errorMessage(e, 'Couldn’t delete the article'));
    },
    onSuccess: (_d, id) => {
      qc.removeQueries({ queryKey: kbKeys.article(id) });
      toast.success('Article deleted');
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: kbKeys.list });
    },
  });
}

let tempSeq = 0;

type CategoryInput = { id?: string; name: string; description: string; icon: string | null };

export function useSaveCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CategoryInput & { tempId?: string }) =>
      saveCategory({ data: { id: input.id, name: input.name, description: input.description, icon: input.icon } }),
    onMutate: async input => {
      await qc.cancelQueries({ queryKey: kbKeys.list });
      const prev = qc.getQueryData<KnowledgeBase>(kbKeys.list);
      qc.setQueryData<KnowledgeBase>(kbKeys.list, kb => {
        if (!kb) return kb;
        if (input.id) {
          return { ...kb, categories: kb.categories.map(c => (c.id === input.id ? { ...c, name: input.name, description: input.description, icon: input.icon } : c)) };
        }
        const position = kb.categories.reduce((m, c) => Math.max(m, c.position), -1) + 1;
        const temp: KbCategory = { id: input.tempId!, name: input.name, slug: '', description: input.description, icon: input.icon, position };
        return { ...kb, categories: [...kb.categories, temp] };
      });
      return { prev };
    },
    onSuccess: ({ category }, input) => {
      qc.setQueryData<KnowledgeBase>(kbKeys.list, kb =>
        kb ? { ...kb, categories: kb.categories.map(c => (c.id === (input.id ?? input.tempId) ? category : c)) } : kb,
      );
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(kbKeys.list, ctx.prev);
      toast.error(errorMessage(e, 'Couldn’t save the category'));
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: kbKeys.list });
    },
  });
}

export function newTempId() {
  return `tmp-${Date.now()}-${++tempSeq}`;
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCategory({ data: { id } }),
    onMutate: async id => {
      await qc.cancelQueries({ queryKey: kbKeys.list });
      const prev = qc.getQueryData<KnowledgeBase>(kbKeys.list);
      qc.setQueryData<KnowledgeBase>(kbKeys.list, kb => (kb ? { ...kb, categories: kb.categories.filter(c => c.id !== id) } : kb));
      return { prev };
    },
    onError: (e, _id, ctx) => {
      if (ctx?.prev) qc.setQueryData(kbKeys.list, ctx.prev);
      toast.error(errorMessage(e, 'Couldn’t delete the category'));
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: kbKeys.list });
    },
  });
}

export function useReorderCategories() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => reorderCategories({ data: { ids } }),
    onMutate: async ids => {
      await qc.cancelQueries({ queryKey: kbKeys.list });
      const prev = qc.getQueryData<KnowledgeBase>(kbKeys.list);
      const order = new Map(ids.map((id, i) => [id, i]));
      qc.setQueryData<KnowledgeBase>(kbKeys.list, kb =>
        kb
          ? {
              ...kb,
              categories: kb.categories
                .map(c => ({ ...c, position: order.get(c.id) ?? c.position }))
                .sort((a, b) => a.position - b.position),
            }
          : kb,
      );
      return { prev };
    },
    onError: (e, _ids, ctx) => {
      if (ctx?.prev) qc.setQueryData(kbKeys.list, ctx.prev);
      toast.error(errorMessage(e, 'Couldn’t reorder the categories'));
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: kbKeys.list });
    },
  });
}
