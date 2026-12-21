import { createFileRoute } from '@tanstack/react-router';
import { Toaster } from 'sonner';
import { helpCenterQuery } from '../lib/queries';
import { useTheme } from '../lib/theme';
import { Layout } from '../shell/Layout';
import { TooltipProvider } from '../ui/Tooltip';

// Pages read localStorage, sessionStorage and window while they render, so they render in the browser; data-only lets a loader read on the server.
export const Route = createFileRoute('/_app')({
  ssr: 'data-only',
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(helpCenterQuery());
  },
  component: AppLayout,
});

function AppLayout() {
  useTheme();
  return (
    <TooltipProvider delayDuration={300}>
      <Layout />
      <Toaster position="bottom-center" closeButton={false} duration={3500} />
    </TooltipProvider>
  );
}
