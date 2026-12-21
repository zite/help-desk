import { ThumbsDown, ThumbsUp } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from '@tanstack/react-router';
import { recordArticleView } from '../functions/recordArticleView.functions';
import { ArticleList, Breadcrumbs, Markdown, StillNeedHelp, type Crumb } from '../components/common';
import { shortDate } from '../lib/format';
import { storedVote, useVoteArticle } from '../lib/mutations';
import { useArticle } from '../lib/queries';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { Container } from '../shell/Layout';
import { Button } from '../ui/Button';
import { EmptyState, Skeleton } from '../ui/Layout';
import { NotFoundPage } from './NotFoundPage';

function Helpful({ articleId }: { articleId: string }) {
  const [vote, setVote] = useState<'yes' | 'no' | null>(() => storedVote(articleId));
  const mutation = useVoteArticle(articleId, () => setVote(null));

  useEffect(() => setVote(storedVote(articleId)), [articleId]);

  const cast = (helpful: boolean) => {
    setVote(helpful ? 'yes' : 'no');
    mutation.mutate(helpful);
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-line bg-card px-5 py-4 sm:flex-row sm:items-center">
      {vote ? (
        <p className="text-ui text-ink animate-fade-in" role="status">
          {vote === 'yes' ? 'Thanks for letting us know.' : 'Thanks. We’ll use this to make the article better.'}
          {vote === 'no' && (
            <>
              {' '}
              <Link to="/requests/new" className="text-accent underline decoration-accent/40 underline-offset-[3px] hover:decoration-accent">
                Ask us directly
              </Link>
            </>
          )}
        </p>
      ) : (
        <>
          <p className="text-ui font-medium text-ink">Was this helpful?</p>
          <div className="flex gap-2 sm:ml-auto">
            <Button variant="secondary" size="sm" leading={<ThumbsUp size={15} />} onClick={() => cast(true)}>
              Yes
            </Button>
            <Button variant="secondary" size="sm" leading={<ThumbsDown size={15} />} onClick={() => cast(false)}>
              No
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

function ArticleSkeleton() {
  return (
    <div className="mt-6">
      <Skeleton className="h-10 w-3/4" />
      <Skeleton className="mt-3 h-3.5 w-32" />
      <div className="mt-10 flex flex-col gap-3">
        {[92, 85, 97, 60, 88, 74].map((w, i) => (
          <Skeleton key={i} className="h-4" style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  );
}

export function ArticlePage() {
  const { slug = '' } = useParams({ strict: false });
  const { data, isLoading, isError, refetch } = useArticle(slug);
  const article = data?.article;
  useDocumentTitle(article?.title ?? null);

  const counted = useRef<string | null>(null);
  useEffect(() => {
    if (!article || counted.current === article.id) return;
    counted.current = article.id;
    recordArticleView({ data: { id: article.id } }).catch(() => {
      // A missed view count isn't worth interrupting the reader.
    });
  }, [article]);

  if (!isLoading && !isError && !article) return <NotFoundPage what="article" />;

  const crumbs: Crumb[] = [{ label: 'Help Center', link: { to: '/' } }];
  if (article?.categoryName && article.categorySlug) crumbs.push({ label: article.categoryName, link: { to: '/c/$slug', params: { slug: article.categorySlug } } });

  return (
    <Container className="py-10 sm:py-14">
      <div className={data && data.related.length > 0 ? 'grid gap-12 lg:grid-cols-[minmax(0,1fr)_280px]' : 'mx-auto max-w-[760px]'}>
        <article className="min-w-0">
          <Breadcrumbs items={[...crumbs, { label: article?.title ?? 'Article' }]} />
          {isLoading ? (
            <ArticleSkeleton />
          ) : isError ? (
            <EmptyState
              compact
              title="This article didn’t load"
              description="Check your connection and try again."
              action={
                <Button variant="secondary" onClick={() => refetch()}>
                  Try again
                </Button>
              }
            />
          ) : (
            article && (
              <>
                <h1 className="mt-6 font-display text-[32px] leading-[40px] tracking-[-0.015em] text-ink text-balance sm:text-[40px] sm:leading-[48px]">{article.title}</h1>
                {article.updatedAt && <p className="mt-3 text-meta text-ink-3">Updated {shortDate(article.updatedAt)}</p>}
                {article.excerpt && <p className="mt-5 text-[17px] leading-[27px] text-ink-2 text-pretty">{article.excerpt}</p>}
                <Markdown className="mt-8 max-w-[68ch] text-[16px] leading-[27px]">{article.body || '_This article has no content yet._'}</Markdown>
                <div className="mt-12">
                  <Helpful articleId={article.id} />
                </div>
              </>
            )
          )}
        </article>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          {data && data.related.length > 0 && (
            <div>
              <h2 className="mb-3 text-micro font-semibold uppercase text-ink-3">Related articles</h2>
              <ArticleList articles={data.related} className="[&_p]:hidden" />
            </div>
          )}
        </aside>
      </div>

      <StillNeedHelp className="mt-14" title="Still stuck?" description="Tell us what you tried and where it went wrong. We’ll take it from there." />
    </Container>
  );
}
