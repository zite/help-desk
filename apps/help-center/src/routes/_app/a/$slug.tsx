import { createFileRoute } from '@tanstack/react-router';
import { articleQuery } from '../../../lib/queries';
import { ArticlePage } from '../../../pages/ArticlePage';

// The view is counted by the page once it shows, never here: this loader also runs when a link is hovered.
export const Route = createFileRoute('/_app/a/$slug')({
  loader: ({ context, params }) => context.queryClient.prefetchQuery(articleQuery(params.slug)),
  component: ArticlePage,
});
