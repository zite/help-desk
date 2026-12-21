import { FileDashed } from '@phosphor-icons/react';
import { Link, useParams } from '@tanstack/react-router';
import { ArticleList, ArticleListSkeleton, Breadcrumbs, StillNeedHelp } from '../components/common';
import { CategoryIcon } from '../lib/categoryIcon';
import { plural } from '../lib/format';
import { useCategory } from '../lib/queries';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { Container } from '../shell/Layout';
import { Button } from '../ui/Button';
import { EmptyState, Skeleton } from '../ui/Layout';
import { NotFoundPage } from './NotFoundPage';

export function CategoryPage() {
  const { slug = '' } = useParams({ strict: false });
  const { data, isLoading, isError, refetch } = useCategory(slug);
  const category = data?.category;
  useDocumentTitle(category?.name ?? null);

  if (!isLoading && !isError && !category) return <NotFoundPage what="topic" />;

  return (
    <Container className="py-10 sm:py-14">
      <Breadcrumbs items={[{ label: 'Help Center', link: { to: '/' } }, { label: category?.name ?? 'Topic' }]} />
      <header className="mt-6 flex items-start gap-4">
        {isLoading ? (
          <Skeleton className="h-12 w-12 rounded-md" />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-selected text-accent">
            <CategoryIcon name={category?.icon} size={24} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          {isLoading ? (
            <>
              <Skeleton className="h-9 w-1/3" />
              <Skeleton className="mt-3 h-4 w-2/3" />
            </>
          ) : (
            <>
              <h1 className="font-display text-[30px] leading-9 text-ink sm:text-display">{category?.name}</h1>
              {category?.description && <p className="mt-1.5 max-w-2xl text-body text-ink-2 text-pretty">{category.description}</p>}
              <p className="mt-2 text-meta text-ink-3">{plural(data?.articles.length ?? 0, 'article')}</p>
            </>
          )}
        </div>
      </header>

      <div className="mt-8">
        {isLoading ? (
          <ArticleListSkeleton rows={5} />
        ) : isError ? (
          <EmptyState
            compact
            title="This topic didn’t load"
            description="Check your connection and try again."
            action={
              <Button variant="secondary" onClick={() => refetch()}>
                Try again
              </Button>
            }
          />
        ) : data && data.articles.length > 0 ? (
          <ArticleList articles={data.articles} />
        ) : (
          <div className="rounded-lg border border-line bg-card">
            <EmptyState
              compact
              icon={<FileDashed size={22} weight="duotone" />}
              title="No articles here yet"
              description="We haven’t published anything in this topic so far. Browse the other topics or ask us directly."
              action={
                <Button asChild variant="secondary">
                  <Link to="/">Browse topics</Link>
                </Button>
              }
            />
          </div>
        )}
      </div>

      <StillNeedHelp className="mt-14" />
    </Container>
  );
}
