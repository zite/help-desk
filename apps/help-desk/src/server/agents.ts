import { ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import type { Agent } from './schemas';
import { isDemo } from './demoPreview';
import { nullable, text } from './util';

type SessionContext = { user?: { email?: string | null; name?: string | null; firstName?: string | null; lastName?: string | null } | null };

export function toAgent(r: { id: string; name?: string; email?: string; role?: string; teamId?: string; active?: boolean; signature?: string }): Agent {
  return {
    id: r.id,
    name: text(r.name) || text(r.email),
    email: text(r.email).toLowerCase(),
    role: text(r.role) || 'Agent',
    teamId: nullable(r.teamId),
    active: r.active !== false,
    signature: text(r.signature),
  };
}

/**
 * The signed-in agent. Anyone who can open this internal app is an org member,
 * so the first visit creates their agent row; the very first person becomes an
 * Admin so a fresh install can always reach Settings.
 */
export async function getMe(context: SessionContext): Promise<Agent> {
  const email = context.user?.email?.toLowerCase();
  if (!email) throw new ZiteError('Sign in to use the help desk', 'UNAUTHORIZED');

  const { records } = await zite.agents.findAll({ filters: { email }, limit: 1 });
  if (records[0]) return toAgent(records[0]);

  // The demo's database is read-only and refuses the whole request on any write,
  // so the visitor acts as the first admin instead of joining.
  if (isDemo(context)) {
    const { records: admins } = await zite.agents.findAll({ filters: { role: 'Admin' }, limit: 1 });
    if (admins[0]) return toAgent(admins[0]);
    return { id: 'demo', name: 'Demo visitor', email, role: 'Admin', teamId: null, active: true, signature: '' };
  }

  const { rows } = await zite.sql({
    query: `SELECT COUNT(*) FILTER (WHERE "role" = 'Admin' AND "email" NOT LIKE '%@example.com') AS "admins" FROM "Agents"`,
  });
  const isFirst = Number(rows[0]?.admins ?? 0) === 0;
  const u = context.user!;
  const name = text(u.name) || [u.firstName, u.lastName].filter(Boolean).join(' ') || email.split('@')[0];
  const created = await zite.agents.create({
    record: { name, email, role: isFirst ? 'Admin' : 'Agent', active: true, signature: '' },
  });
  return toAgent(created);
}

export async function assertAdmin(context: SessionContext) {
  const me = await getMe(context);
  if (me.role !== 'Admin') throw new ZiteError('Only admins can change this', 'FORBIDDEN');
  return me;
}
