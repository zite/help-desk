import { ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import type { Agent, TicketPatch } from './schemas';
import { logEvent, slaDueDates } from './tickets';
import { joinTags, parseTags, text } from './util';

/**
 * Apply a patch to one ticket and write a timeline event per change, so the
 * conversation always tells the story of who did what.
 */
export async function applyTicketPatch(id: string, patch: TicketPatch, me: Agent) {
  const existing = await zite.tickets.findOne({ id });
  if (!existing) throw new ZiteError('Ticket not found', 'NOT_FOUND');

  const record: Record<string, unknown> = {};
  const events: string[] = [];

  if (patch.subject !== undefined && patch.subject !== existing.subject) {
    record.subject = patch.subject;
    events.push(`renamed the ticket to “${patch.subject}”`);
  }

  if (patch.status !== undefined && patch.status !== existing.status) {
    record.status = patch.status;
    if (patch.status === 'Solved' || patch.status === 'Closed') {
      if (!existing.solvedAt) record.solvedAt = new Date().toISOString();
      record.awaitingAgent = false;
      record.snoozedUntil = null;
    } else if (existing.status === 'Solved' || existing.status === 'Closed') {
      record.solvedAt = null;
    }
    events.push(`set status to ${patch.status}`);
  }

  if (patch.priority !== undefined && patch.priority !== existing.priority) {
    record.priority = patch.priority;
    // created_at isn't on the typed record, so read it through SQL.
    const { rows } = await zite.sql({ query: `SELECT COALESCE("openedAt", created_at) AS created_at FROM "Tickets" WHERE id::text = $1`, params: [id] });
    const started = rows[0]?.created_at ? new Date(String(rows[0].created_at)) : new Date();
    const due = await slaDueDates(patch.priority, started);
    if (!existing.firstResponseAt) record.firstResponseDueAt = due.firstResponseDueAt;
    record.resolutionDueAt = due.resolutionDueAt;
    events.push(`set priority to ${patch.priority}`);
  }

  if (patch.assigneeId !== undefined && (patch.assigneeId ?? '') !== text(existing.assigneeId)) {
    record.assigneeId = patch.assigneeId ?? '';
    if (patch.assigneeId) {
      const agent = patch.assigneeId === me.id ? me : await zite.agents.findOne({ id: patch.assigneeId });
      if (!agent) throw new ZiteError('That agent no longer exists', 'BAD_REQUEST');
      events.push(patch.assigneeId === me.id ? 'took the ticket' : `assigned the ticket to ${agent.name}`);
      // Picking a ticket up moves a fresh one out of New.
      if (existing.status === 'New' && patch.status === undefined) record.status = 'Open';
    } else {
      events.push('unassigned the ticket');
    }
  }

  if (patch.teamId !== undefined && (patch.teamId ?? '') !== text(existing.teamId)) {
    record.teamId = patch.teamId ?? '';
    if (patch.teamId) {
      const team = await zite.teams.findOne({ id: patch.teamId });
      events.push(`moved the ticket to ${team?.name ?? 'a team'}`);
    } else {
      events.push('removed the team');
    }
  }

  if (patch.tags !== undefined || patch.addTags !== undefined) {
    const before = parseTags(existing.tags);
    const next = patch.tags ?? [...before, ...(patch.addTags ?? [])];
    const joined = joinTags(next);
    if (joined !== joinTags(before)) {
      record.tags = joined;
      const added = next.filter(t => !before.includes(t));
      const removed = before.filter(t => !next.includes(t));
      if (added.length) events.push(`added ${added.map(t => `#${t}`).join(', ')}`);
      if (removed.length) events.push(`removed ${removed.map(t => `#${t}`).join(', ')}`);
      await ensureTags(added);
    }
  }

  if (patch.snoozedUntil !== undefined) {
    record.snoozedUntil = patch.snoozedUntil;
    events.push(patch.snoozedUntil ? `snoozed the ticket until ${new Date(patch.snoozedUntil).toUTCString().slice(0, 22)}` : 'woke the ticket');
  }

  if (patch.customerId !== undefined && patch.customerId !== existing.customerId) {
    record.customerId = patch.customerId;
    events.push('changed the requester');
  }

  if (Object.keys(record).length === 0) return { changed: false };
  await zite.tickets.update({ id, record });
  for (const e of events) await logEvent(id, me, `${me.name} ${e}`);
  return { changed: true };
}

/** Keep the tag catalogue in step with what's actually used. */
export async function ensureTags(names: string[]) {
  if (names.length === 0) return;
  const { records } = await zite.tags.findAll({ limit: 2000 });
  const known = new Set(records.map(r => text(r.name).toLowerCase()));
  const fresh = [...new Set(names)].filter(n => !known.has(n));
  if (fresh.length) await zite.tags.bulkCreate({ records: fresh.map(name => ({ name, color: '' })) });
}
