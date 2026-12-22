import { BookOpenText, CaretRight } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
import { ArticleList, ArticleListSkeleton, StillNeedHelp } from '../components/common';
import { ArticleSearch } from '../components/ArticleSearch';
import { CategoryIcon } from '../lib/categoryIcon';
import { plural } from '../lib/format';
import { useHelpCenter, type CategorySummary } from '../lib/queries';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { Container } from '../shell/Layout';
import { cn } from '../ui/cn';
import { Skeleton } from '../ui/Layout';

function CategoryCard({ category, wide }: { category: CategorySummary; wide: boolean }) {
  return (
    <Link
      to="/c/$slug"
      params={{ slug: category.slug }}
      className={cn('group flex items-start gap-4 rounded-lg border border-line bg-card p-5 shadow-hairline transition-[border-color,box-shadow] hover:border-line-strong hover:shadow-raised sm:p-6', wide && 'sm:col-span-2')}
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-selected text-accent">
        <CategoryIcon name={category.icon} size={22} />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-title font-semibold text-ink group-hover:text-accent">{category.name}</h3>
        {category.description && <p className="mt-1 text-ui text-ink-2 text-pretty">{category.description}</p>}
        <div className="mt-3 text-meta text-ink-3">{category.articleCount ? plural(category.articleCount, 'article') : 'Articles coming soon'}</div>
      </div>
      <CaretRight size={16} className="mt-1 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
    </Link>
  );
}

function CategoriesSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex gap-4 rounded-lg border border-line bg-card p-6">
          <Skeleton className="h-11 w-11 rounded-md" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3.5 w-4/5" />
            <Skeleton className="mt-2 h-3 w-1/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function HomePage() {
  const { data, isLoading } = useHelpCenter();
  useDocumentTitle(null);
  const categories = data?.categories ?? [];
  const popular = data?.popular ?? [];
  const nothingYet = !isLoading && categories.length === 0 && popular.length === 0;

  return (
    <>
      <section className="border-b border-line bg-card">
        <Container narrow className="py-14 text-center sm:py-20">
          <h1 className="font-display text-[38px] leading-[44px] tracking-[-0.02em] text-ink text-balance sm:text-[52px] sm:leading-[58px]">How can we help?</h1>
          {isLoading ? (
            <Skeleton className="mx-auto mt-4 h-5 w-2/3" />
          ) : (
            <p className="mx-auto mt-3 max-w-xl text-[17px] leading-[26px] text-ink-2 text-pretty">{data?.settings.tagline}</p>
          )}
          <ArticleSearch className="mx-auto mt-8 max-w-[640px]" />
        </Container>
      </section>

      <Container className="flex flex-col gap-14 py-12 sm:py-16">
        {nothingYet ? (
          <div className="flex flex-col items-center rounded-lg border border-line bg-card px-6 py-14 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-selected text-accent">
              <BookOpenText size={22} weight="duotone" />
            </div>
            <h2 className="font-display text-display-sm text-ink">No articles published yet</h2>
            <p className="mt-1.5 max-w-md text-body text-ink-2">Ask us directly below and we’ll answer you personally.</p>
            <p className="mt-4 text-meta text-ink-3">Articles published from the Help Desk knowledge base show up here.</p>
          </div>
        ) : (
          <>
            <section id="topics" className="scroll-mt-24">
              <div className="mb-5 flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-display-sm text-ink">Browse topics</h2>
                  <p className="mt-1 text-ui text-ink-2">Guides and answers, grouped by what you’re trying to do.</p>
                </div>
              </div>
              {isLoading ? (
                <CategoriesSkeleton />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {categories.map((c, i) => (
                    <CategoryCard key={c.id} category={c} wide={categories.length % 2 === 1 && i === categories.length - 1} />
                  ))}
                </div>
              )}
            </section>

            {(isLoading || popular.length > 0) && (
              <section>
                <h2 className="mb-5 font-display text-display-sm text-ink">Popular articles</h2>
                {isLoading ? <ArticleListSkeleton rows={5} /> : <ArticleList articles={popular} showCategory />}
              </section>
            )}
          </>
        )}

        <StillNeedHelp />
      </Container>
    </>
  );
}
