import { createFileRoute } from '@tanstack/react-router';
import { Toaster } from 'sonner';
import { ConfirmProvider } from '../lib/confirm';
import { WorkspaceProvider } from '../lib/workspace';
import { AppActionsProvider } from '../shell/actions';
import { AppShell, ShellSkeleton } from '../shell/AppShell';
import { TooltipProvider } from '../ui/Tooltip';

// Pages read localStorage and window while they render, so they render in the browser; data-only lets a loader read on the server.
export const Route = createFileRoute('/_app')({
  ssr: 'data-only',
  component: AppLayout,
});

function AppLayout() {
  return (
    <TooltipProvider delayDuration={350}>
      <WorkspaceProvider fallback={<ShellSkeleton />} seeding={<ShellSkeleton message="Setting up your help desk" />}>
        <ConfirmProvider>
          <AppActionsProvider>
            <AppShell />
          </AppActionsProvider>
        </ConfirmProvider>
      </WorkspaceProvider>
      <Toaster position="bottom-left" closeButton={false} duration={3500} />
    </TooltipProvider>
  );
}
