import { ArrowRight, FileText, MagnifyingGlass, X } from '@phosphor-icons/react';
import { useId, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useDebounce } from 'use-debounce';
import { useArticleSearch } from '../lib/queries';
import { cn } from '../ui/cn';
import { Skeleton } from '../ui/Layout';

/** The big search field with instant suggestions. Enter opens the full results page. */
export function ArticleSearch({ initial = '', size = 'lg', autoFocus, className }: { initial?: string; size?: 'lg' | 'md'; autoFocus?: boolean; className?: string }) {
  const [q, setQ] = useState(initial);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [debounced] = useDebounce(q.trim(), 180);
  const { data, isFetching } = useArticleSearch(debounced, 6);
  const navigate = useNavigate();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const results = debounced.length >= 2 ? (data?.results ?? []) : [];
  const showPanel = open && q.trim().length >= 2;
  const waiting = q.trim() !== debounced || (isFetching && !data);

  const goToResults = () => {
    const term = q.trim();
    if (!term) return;
    setOpen(false);
    navigate({ to: '/search', search: { q: term } });
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive(i => Math.min(results.length, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(i => Math.max(-1, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const hit = results[active];
      if (hit) {
        setOpen(false);
        navigate({ to: '/a/$slug', params: { slug: hit.slug } });
      } else goToResults();
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className={cn('relative', className)}>
      <form
        role="search"
        onSubmit={e => {
          e.preventDefault();
          goToResults();
        }}
      >
        <MagnifyingGlass size={size === 'lg' ? 20 : 17} className={cn('pointer-events-none absolute top-1/2 -translate-y-1/2 text-ink-3', size === 'lg' ? 'left-5' : 'left-3.5')} />
        <input
          ref={inputRef}
          type="search"
          value={q}
          autoFocus={autoFocus}
          aria-label="Search help articles"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          role="combobox"
          placeholder="Search for answers"
          onChange={e => {
            setQ(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
          className={cn(
            'w-full rounded-lg border border-control bg-card text-ink shadow-raised transition-[border-color,box-shadow] placeholder:text-ink-3 hover:border-ink-3 focus:border-accent focus:outline-none focus:ring-[4px] focus:ring-accent/20 [&::-webkit-search-cancel-button]:hidden',
            size === 'lg' ? 'h-14 pl-14 pr-12 text-[17px]' : 'h-11 pl-11 pr-10 text-body',
          )}
        />
        {q && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQ('');
              inputRef.current?.focus();
            }}
            className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-ink-3 hover:bg-hover hover:text-ink"
          >
            <X size={15} />
          </button>
        )}
      </form>

      {showPanel && (
        <div id={listId} role="listbox" className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-lg border border-line bg-card text-left shadow-pop animate-pop-in">
          {waiting && results.length === 0 ? (
            <div className="flex flex-col gap-3 p-4">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-4 text-ui text-ink-2">No articles match “{q.trim()}”. Try different words, or submit a request.</div>
          ) : (
            <ul className="py-1">
              {results.map((a, i) => (
                <li key={a.id} role="option" aria-selected={active === i}>
                  <button
                    type="button"
                    onMouseDown={e => e.preventDefault()}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => {
                      setOpen(false);
                      navigate({ to: '/a/$slug', params: { slug: a.slug } });
                    }}
                    className={cn('flex w-full items-start gap-3 px-4 py-2.5 text-left', active === i && 'bg-sunken')}
                  >
                    <FileText size={17} className="mt-0.5 shrink-0 text-ink-3" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-ui font-medium text-ink">{a.title}</span>
                      {a.categoryName && <span className="block truncate text-meta text-ink-3">{a.categoryName}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onMouseDown={e => e.preventDefault()}
            onMouseEnter={() => setActive(results.length)}
            onClick={goToResults}
            className={cn('flex w-full items-center gap-2 border-t border-line px-4 py-2.5 text-left text-ui text-accent', active === results.length && 'bg-sunken')}
          >
            See all results for “{q.trim()}”
            <ArrowRight size={14} className="ml-auto" />
          </button>
        </div>
      )}
    </div>
  );
}
