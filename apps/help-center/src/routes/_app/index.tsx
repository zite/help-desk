import { createFileRoute } from '@tanstack/react-router';
import { helpCenterQuery } from '../../lib/queries';
import { HomePage } from '../../pages/HomePage';

export const Route = createFileRoute('/_app/')({
  loader: ({ context }) => context.queryClient.prefetchQuery(helpCenterQuery()),
  component: HomePage,
});
