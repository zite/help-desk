import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { seedSampleData } from '../functions/seedSampleData.functions';
import { useBootstrap, qk } from './queries';
import type { Agent, Macro, SavedView, Tag, Team, Workspace } from './types';

type Indexed = Workspace & {
  agentById: Map<string, Agent>;
  teamById: Map<string, Team>;
  tagByName: Map<string, Tag>;
  macroById: Map<string, Macro>;
  viewById: Map<string, SavedView>;
  isAdmin: boolean;
  activeAgents: Agent[];
};

const WorkspaceContext = createContext<Indexed | null>(null);

/** Reference data, indexed. Only callable under <WorkspaceProvider>, which renders once it's loaded. */
export function useWorkspace() {
  const ws = useContext(WorkspaceContext);
  if (!ws) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ws;
}

export function WorkspaceProvider({ children, fallback, seeding }: { children: ReactNode; fallback: ReactNode; seeding: ReactNode }) {
  const q = useBootstrap();
  const qc = useQueryClient();
  const asked = useRef(false);

  // A fresh install opens on a sample desk rather than an empty one.
  const seed = useMutation({
    mutationFn: () => seedSampleData({ data: {} }),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: qk.bootstrap });
      qc.invalidateQueries({ queryKey: qk.ticketsAll });
    },
  });
  useEffect(() => {
    if (q.data && !q.data.hasTickets && !asked.current) {
      asked.current = true;
      seed.mutate();
    }
  }, [q.data]);

  const value = useMemo<Indexed | null>(() => {
    const d = q.data;
    if (!d) return null;
    return {
      ...d,
      agentById: new Map(d.agents.map(a => [a.id, a])),
      teamById: new Map(d.teams.map(t => [t.id, t])),
      tagByName: new Map(d.tags.map(t => [t.name, t])),
      macroById: new Map(d.macros.map(m => [m.id, m])),
      viewById: new Map(d.views.map(v => [v.id, v])),
      isAdmin: d.me.role === 'Admin',
      activeAgents: d.agents.filter(a => a.active),
    };
  }, [q.data]);

  if (q.isError && !value) {
    return (
      <div className="grid h-full place-items-center p-6 text-center">
        <div>
          <p className="font-display text-display-sm">We couldn’t load the help desk</p>
          <p className="mt-1 text-body text-ink-2">Check your connection and try again.</p>
          <button className="mt-4 text-ui font-medium text-accent underline" onClick={() => q.refetch()}>
            Try again
          </button>
        </div>
      </div>
    );
  }
  if (!value) return <>{fallback}</>;
  if (!value.hasTickets && (seed.isPending || !asked.current)) return <>{seeding}</>;
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}
