import { createFileRoute } from '@tanstack/react-router';
import { categoryQuery } from '../../../lib/queries';
import { CategoryPage } from '../../../pages/CategoryPage';

export const Route = createFileRoute('/_app/c/$slug')({
  loader: ({ context, params }) => context.queryClient.prefetchQuery(categoryQuery(params.slug)),
  component: CategoryPage,
});
