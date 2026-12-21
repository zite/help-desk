import { MagnifyingGlass } from '@phosphor-icons/react';
import { useSearch } from '@tanstack/react-router';
import { ArticleList, ArticleListSkeleton, Breadcrumbs, StillNeedHelp } from '../components/common';
import { ArticleSearch } from '../components/ArticleSearch';
import { plural } from '../lib/format';
import { useArticleSearch } from '../lib/queries';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { Container } from '../shell/Layout';
import { EmptyState } from '../ui/Layout';

export function SearchPage() {
  const q = useSearch({ from: '/_app/search', select: s => (s.q ?? '').trim() });
  const { data, isLoading, isPlaceholderData } = useArticleSearch(q, 10);
  useDocumentTitle(q ? `Search: ${q}` : 'Search');
  const results = q.length >= 2 ? (data?.results ?? []) : [];
  const loading = q.length >= 2 && (isLoading || isPlaceholderData);

  return (
    <Container className="py-10 sm:py-14">
      <Breadcrumbs items={[{ label: 'Help Center', link: { to: '/' } }, { label: 'Search' }]} />
      <h1 className="mt-6 font-display text-[30px] leading-9 text-ink sm:text-display">{q ? <>Results for “{q}”</> : 'Search the Help Center'}</h1>
      <ArticleSearch key={q} initial={q} size="md" className="mt-6 max-w-[640px]" />

      <div className="mt-8">
        {q.length < 2 ? (
          <p className="text-body text-ink-2">Type at least two letters to search every article.</p>
        ) : loading ? (
          <ArticleListSkeleton rows={4} />
        ) : results.length === 0 ? (
          <div className="rounded-lg border border-line bg-card">
            <EmptyState
              compact
              icon={<MagnifyingGlass size={22} weight="duotone" />}
              title="No articles match that"
              description="Try fewer or different words. If you still can’t find it, submit a request and we’ll help."
            />
          </div>
        ) : (
          <>
            <p className="mb-3 text-meta text-ink-3">{plural(results.length, 'article')}</p>
            <ArticleList articles={results} showCategory />
          </>
        )}
      </div>

      <StillNeedHelp className="mt-14" />
    </Container>
  );
}
