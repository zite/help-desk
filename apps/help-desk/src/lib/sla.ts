import type { TicketRow } from './types';

export type SlaState = { target: 'First reply' | 'Resolution'; due: string; state: 'ok' | 'risk' | 'breached'; minutes: number };

const RISK_MINUTES = 60;

/**
 * The SLA that matters right now: first reply until there is one, then
 * resolution. Paused (null) once solved, or while waiting on the customer.
 */
export function slaFor(t: Pick<TicketRow, 'status' | 'firstResponseAt' | 'firstResponseDueAt' | 'resolutionDueAt'>, now = Date.now()): SlaState | null {
  if (t.status === 'Solved' || t.status === 'Closed') return null;
  let target: SlaState['target'];
  let due: string | null;
  if (!t.firstResponseAt && t.firstResponseDueAt) {
    target = 'First reply';
    due = t.firstResponseDueAt;
  } else {
    if (t.status === 'Pending') return null;
    target = 'Resolution';
    due = t.resolutionDueAt;
  }
  if (!due) return null;
  const minutes = (new Date(due).getTime() - now) / 60_000;
  return { target, due, minutes, state: minutes < 0 ? 'breached' : minutes <= RISK_MINUTES ? 'risk' : 'ok' };
}

export function isAtRisk(t: TicketRow) {
  if (!['New', 'Open', 'On hold'].includes(t.status)) return false;
  const now = Date.now() + RISK_MINUTES * 60_000;
  const first = !t.firstResponseAt && t.firstResponseDueAt && new Date(t.firstResponseDueAt).getTime() < now;
  const resolution = t.resolutionDueAt && new Date(t.resolutionDueAt).getTime() < now;
  return Boolean(first || resolution);
}
