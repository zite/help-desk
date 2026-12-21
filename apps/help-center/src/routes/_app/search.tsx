import { createFileRoute } from '@tanstack/react-router';
import { searchQuery } from '../../lib/queries';
import { SearchPage } from '../../pages/SearchPage';

export const Route = createFileRoute('/_app/search')({
  // A typed-in ?q=404 arrives as a number, so any value is read as text.
  validateSearch: (search: Record<string, unknown>): { q?: string } => (search.q == null ? {} : { q: String(search.q) }),
  loaderDeps: ({ search }) => ({ q: (search.q ?? '').trim() }),
  loader: ({ context, deps }) => (deps.q.length >= 2 ? context.queryClient.prefetchQuery(searchQuery(deps.q, 10)) : undefined),
  component: SearchPage,
});
