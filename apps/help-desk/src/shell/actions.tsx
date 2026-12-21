import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export type NewTicketDefaults = { customerId?: string; customerName?: string };

type Actions = {
  openNewTicket: (defaults?: NewTicketDefaults) => void;
  openPalette: () => void;
  openShortcuts: () => void;
};

type State = {
  newTicket: NewTicketDefaults | null;
  palette: boolean;
  shortcuts: boolean;
};

const ActionsContext = createContext<Actions | null>(null);
const StateContext = createContext<[State, (s: Partial<State>) => void] | null>(null);

export function useAppActions() {
  const a = useContext(ActionsContext);
  if (!a) throw new Error('useAppActions must be used inside AppActionsProvider');
  return a;
}

export function useAppActionState() {
  const s = useContext(StateContext);
  if (!s) throw new Error('useAppActionState must be used inside AppActionsProvider');
  return s;
}

export function AppActionsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ newTicket: null, palette: false, shortcuts: false });
  const set = (s: Partial<State>) => setState(prev => ({ ...prev, ...s }));
  const actions = useMemo<Actions>(
    () => ({
      openNewTicket: defaults => setState(prev => ({ ...prev, newTicket: defaults ?? {} })),
      openPalette: () => setState(prev => ({ ...prev, palette: true })),
      openShortcuts: () => setState(prev => ({ ...prev, shortcuts: true })),
    }),
    [],
  );
  return (
    <ActionsContext.Provider value={actions}>
      <StateContext.Provider value={[state, set]}>{children}</StateContext.Provider>
    </ActionsContext.Provider>
  );
}
