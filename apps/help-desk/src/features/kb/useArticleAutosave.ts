import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useDebouncedCallback } from 'use-debounce';
import { saveArticle } from '../../functions/saveArticle.functions';
import { errorMessage } from '../../lib/errors';
import { kbKeys, patchListArticle, toSummary, upsertListArticle, type ArticleStatus, type KbArticle, type KnowledgeBase } from './queries';

export type ArticleDraft = { title: string; excerpt: string; body: string; categoryId: string | null; status: ArticleStatus };

export type SaveState = 'saved' | 'saving' | 'error';

/**
 * Debounced, ordered autosave. The list cache changes on every keystroke; the
 * server sees one save per pause. Saves run one after another so a create
 * always lands before the update that follows it.
 */
export function useArticleAutosave(initialId: string | null, onCreated: (article: KbArticle) => void) {
  const qc = useQueryClient();
  const idRef = useRef(initialId);
  const pending = useRef<ArticleDraft | null>(null);
  const chain = useRef<Promise<void>>(Promise.resolve());
  const inFlight = useRef(0);
  const mounted = useRef(true);
  const createdCb = useRef(onCreated);
  createdCb.current = onCreated;
  const [state, setState] = useState<SaveState>('saved');

  const run = useCallback(() => {
    const draft = pending.current;
    if (!draft) return;
    pending.current = null;
    inFlight.current++;
    chain.current = chain.current.then(async () => {
      const wasNew = !idRef.current;
      try {
        const { article } = await saveArticle({ data: { id: idRef.current ?? undefined, ...draft } });
        idRef.current = article.id;
        qc.setQueryData(kbKeys.article(article.id), { article });
        const listed = qc.getQueryData<KnowledgeBase>(kbKeys.list)?.articles.some(a => a.id === article.id);
        // Keep what the writer typed since this save left; only take the server's own fields.
        if (listed) patchListArticle(qc, article.id, { slug: article.slug, updatedAt: article.updatedAt, authorId: article.authorId });
        else upsertListArticle(qc, { ...toSummary(article), ...(pending.current ?? {}) });
        if (wasNew && mounted.current) createdCb.current(article);
        inFlight.current--;
        if (mounted.current && inFlight.current === 0 && !pending.current) setState('saved');
      } catch (e) {
        inFlight.current--;
        pending.current = pending.current ?? draft;
        if (mounted.current) setState('error');
        toast.error(errorMessage(e, 'Couldn’t save the article'));
      }
    });
  }, [qc]);

  const debounced = useDebouncedCallback(run, 800);

  const schedule = useCallback(
    (draft: ArticleDraft) => {
      pending.current = draft;
      setState('saving');
      if (idRef.current) {
        patchListArticle(qc, idRef.current, {
          title: draft.title,
          excerpt: draft.excerpt,
          categoryId: draft.categoryId,
          status: draft.status,
          updatedAt: new Date().toISOString(),
        });
      }
      debounced();
    },
    [qc, debounced],
  );

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      debounced.flush();
    };
  }, [debounced]);

  return { state, schedule, flush: debounced.flush, cancel: debounced.cancel, idRef };
}
