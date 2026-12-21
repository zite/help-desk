import { Outlet, useNavigate } from '@tanstack/react-router';
import { useHotkeys } from '../lib/hotkeys';
import { inboxLink } from '../lib/links';
import { useAppActions, useAppActionState } from './actions';
import { CommandPalette } from './CommandPalette';
import { NewTicketDialog } from './NewTicketDialog';
import { ShortcutsDialog } from './ShortcutsDialog';
import { TopBar } from './TopBar';

export function AppShell() {
  const navigate = useNavigate();
  const { openNewTicket, openPalette, openShortcuts } = useAppActions();
  const [state, set] = useAppActionState();

  useHotkeys({
    'mod+k': () => openPalette(),
    c: () => openNewTicket(),
    '?': () => openShortcuts(),
    'g i': () => navigate(inboxLink('mine')),
    'g c': () => navigate({ to: '/customers' }),
    'g k': () => navigate({ to: '/kb' }),
    'g r': () => navigate({ to: '/reports' }),
    'g s': () => navigate({ to: '/settings/$section', params: { section: 'general' } }),
  });

  return (
    <div className="flex h-dvh flex-col bg-paper">
      <TopBar />
      <main id="main" className="min-h-0 flex-1">
        <Outlet />
      </main>
      <CommandPalette open={state.palette} onOpenChange={v => set({ palette: v })} />
      <ShortcutsDialog open={state.shortcuts} onOpenChange={v => set({ shortcuts: v })} />
      <NewTicketDialog defaults={state.newTicket} onClose={() => set({ newTicket: null })} />
    </div>
  );
}

/** The first paint while reference data loads: the shell's outline, not a spinner. */
export function ShellSkeleton({ message }: { message?: string }) {
  return (
    <div className="flex h-dvh flex-col bg-paper">
      <div className="flex h-[52px] shrink-0 items-center gap-3 border-b border-line bg-card px-4">
        <div className="skeleton h-[26px] w-[26px] rounded-md" />
        <div className="skeleton h-4 w-40" />
        <div className="ml-6 hidden gap-2 md:flex">
          {[56, 80, 104, 64, 64].map(w => (
            <div key={w} className="skeleton h-4" style={{ width: w }} />
          ))}
        </div>
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="hidden w-[232px] flex-col gap-3 p-4 lg:flex">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="skeleton h-4" style={{ width: `${55 + ((i * 17) % 35)}%` }} />
          ))}
        </div>
        <div className="flex w-full max-w-[400px] flex-col border-x border-line bg-card">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="flex flex-col gap-2 border-b border-line px-5 py-4">
              <div className="skeleton h-3.5" style={{ width: `${45 + ((i * 29) % 40)}%` }} />
              <div className="skeleton h-3" style={{ width: `${60 + ((i * 13) % 30)}%` }} />
            </div>
          ))}
        </div>
        <div className="flex flex-1 items-center justify-center bg-card">
          {message && (
            <div className="text-center animate-rise-in">
              <p className="font-display text-display-sm text-ink">{message}</p>
              <p className="mt-1 text-body text-ink-2">Adding sample customers, tickets and articles so you can look around.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
