import { zite } from 'zitejs/db';
import { iso, nullable, num, text } from './util';

/** Tickets in scope with their open time; every query reads from this. Params: $1 days, $2 teamId, $3 assigneeId ('' = any). */
const SCOPE = `WITH f AS (
  SELECT t.*, COALESCE(t."openedAt", t.created_at) AS opened FROM "Tickets" t
  WHERE ($2::text = '' OR t."teamId" = $2::text) AND ($3::text = '' OR t."assigneeId" = $3::text)
)`;
const DONE = `('Solved','Closed')`;
const OPEN = `('New','Open','Pending','On hold')`;
const SINCE = `NOW() - make_interval(days => $1::int)`;
const MINS = (from: string, to: string) => `EXTRACT(EPOCH FROM (${to} - ${from})) / 60`;

export type ReportFilters = { days: number; teamId: string; assigneeId: string };

export type Kpis = {
  created: number;
  solved: number;
  medianFirstReplyMins: number | null;
  p90FirstReplyMins: number | null;
  medianResolutionMins: number | null;
  slaAttainment: number | null;
  csat: number | null;
  csatResponses: number;
  csatResponseRate: number | null;
};

const maybe = (v: unknown) => (v == null ? null : num(v));
const ratio = (part: number, whole: number) => (whole > 0 ? part / whole : null);

/** The current period (off 0) and the one before it (off 1), in one pass. */
async function kpis(params: unknown[]) {
  const { rows } = await zite.sql({
    query: `${SCOPE}, p AS (
      SELECT off, NOW() - make_interval(days => $1::int * (off + 1)) AS s, NOW() - make_interval(days => $1::int * off) AS e
      FROM (VALUES (0), (1)) v(off)
    )
    SELECT p.off,
      COUNT(f.id) FILTER (WHERE f.opened >= p.s AND f.opened < p.e) AS created,
      COUNT(f.id) FILTER (WHERE f."status" IN ${DONE} AND f."solvedAt" >= p.s AND f."solvedAt" < p.e) AS solved,
      PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY ${MINS('f.opened', 'f."firstResponseAt"')})
        FILTER (WHERE f."firstResponseAt" IS NOT NULL AND f.opened >= p.s AND f.opened < p.e) AS "frtMed",
      PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY ${MINS('f.opened', 'f."firstResponseAt"')})
        FILTER (WHERE f."firstResponseAt" IS NOT NULL AND f.opened >= p.s AND f.opened < p.e) AS "frtP90",
      PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY ${MINS('f.opened', 'f."solvedAt"')})
        FILTER (WHERE f."status" IN ${DONE} AND f."solvedAt" >= p.s AND f."solvedAt" < p.e) AS "resMed",
      COUNT(f.id) FILTER (WHERE f."firstResponseDueAt" IS NOT NULL AND f.opened >= p.s AND f.opened < p.e
        AND f."firstResponseAt" IS NOT NULL AND f."firstResponseAt" <= f."firstResponseDueAt") AS "slaMet",
      COUNT(f.id) FILTER (WHERE f."firstResponseDueAt" IS NOT NULL AND f.opened >= p.s AND f.opened < p.e
        AND (f."firstResponseAt" > f."firstResponseDueAt" OR (f."firstResponseAt" IS NULL AND f."firstResponseDueAt" < NOW()))) AS "slaBreached",
      COUNT(f.id) FILTER (WHERE f."csatRating" = 'Good' AND f."csatAt" >= p.s AND f."csatAt" < p.e) AS good,
      COUNT(f.id) FILTER (WHERE f."csatRating" = 'Bad' AND f."csatAt" >= p.s AND f."csatAt" < p.e) AS bad
    FROM p LEFT JOIN f ON TRUE
    GROUP BY p.off ORDER BY p.off`,
    params,
  });
  const toKpis = (r: Record<string, unknown> | undefined): Kpis => {
    const solved = num(r?.solved);
    const good = num(r?.good);
    const rated = good + num(r?.bad);
    const met = num(r?.slaMet);
    return {
      created: num(r?.created),
      solved,
      medianFirstReplyMins: maybe(r?.frtMed),
      p90FirstReplyMins: maybe(r?.frtP90),
      medianResolutionMins: maybe(r?.resMed),
      slaAttainment: ratio(met, met + num(r?.slaBreached)),
      csat: ratio(good, rated),
      csatResponses: rated,
      csatResponseRate: ratio(rated, solved),
    };
  };
  return { current: toKpis(rows.find(r => num(r.off) === 0)), previous: toKpis(rows.find(r => num(r.off) === 1)) };
}

async function daily(params: unknown[]) {
  const { rows } = await zite.sql({
    query: `${SCOPE}, d AS (SELECT generate_series(CURRENT_DATE - ($1::int - 1), CURRENT_DATE, INTERVAL '1 day')::date AS day)
    SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
      COUNT(f.id) FILTER (WHERE f.opened::date = d.day) AS created,
      COUNT(f.id) FILTER (WHERE f."status" IN ${DONE} AND f."solvedAt"::date = d.day) AS solved
    FROM d LEFT JOIN f ON f.opened::date = d.day OR f."solvedAt"::date = d.day
    GROUP BY d.day ORDER BY d.day`,
    params,
  });
  return rows.map(r => ({ day: text(r.day), created: num(r.created), solved: num(r.solved) }));
}

async function counts(params: unknown[], column: 'status' | 'channel' | 'priority', where: string) {
  const { rows } = await zite.sql({
    query: `${SCOPE} SELECT COALESCE(NULLIF(f."${column}", ''), 'Unknown') AS k, COUNT(*) AS count
      FROM f WHERE ${where} AND $1::int > 0 GROUP BY 1 ORDER BY 2 DESC, 1`,
    params,
  });
  return rows.map(r => ({ key: text(r.k), count: num(r.count) }));
}

async function topTags(params: unknown[]) {
  const { rows } = await zite.sql({
    query: `${SCOPE} SELECT lower(trim(tag)) AS tag, COUNT(*) AS count
      FROM f, unnest(string_to_array(COALESCE(f."tags", ''), ',')) AS tag
      WHERE f.opened >= ${SINCE} AND trim(tag) <> ''
      GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 8`,
    params,
  });
  return rows.map(r => ({ tag: text(r.tag), count: num(r.count) }));
}

async function agents(params: unknown[]) {
  const { rows } = await zite.sql({
    query: `${SCOPE}
    SELECT a.id::text AS "agentId",
      COUNT(f.id) FILTER (WHERE f."status" IN ${OPEN}) AS "openNow",
      COUNT(f.id) FILTER (WHERE f."status" IN ${DONE} AND f."solvedAt" >= ${SINCE}) AS solved,
      PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY ${MINS('f.opened', 'f."firstResponseAt"')})
        FILTER (WHERE f."firstResponseAt" IS NOT NULL AND f.opened >= ${SINCE}) AS "frtMed",
      COUNT(f.id) FILTER (WHERE f."csatRating" = 'Good' AND f."csatAt" >= ${SINCE}) AS good,
      COUNT(f.id) FILTER (WHERE f."csatRating" = 'Bad' AND f."csatAt" >= ${SINCE}) AS bad
    FROM "Agents" a LEFT JOIN f ON f."assigneeId" = a.id::text
    WHERE ($3::text = '' OR a.id::text = $3::text)
    GROUP BY a.id
    HAVING COUNT(f.id) > 0 OR ($2::text = '' AND bool_or(a."active" IS NOT FALSE))
    ORDER BY solved DESC, "openNow" DESC`,
    params,
  });
  return rows.map(r => {
    const good = num(r.good);
    const rated = good + num(r.bad);
    return {
      agentId: text(r.agentId),
      openNow: num(r.openNow),
      solved: num(r.solved),
      medianFirstReplyMins: maybe(r.frtMed),
      csat: ratio(good, rated),
      csatResponses: rated,
    };
  });
}

async function recentFeedback(params: unknown[]) {
  const { rows } = await zite.sql({
    query: `${SCOPE}
    SELECT f.id::text AS "ticketId", f."number", f."subject", f."csatRating" AS rating, f."csatComment" AS comment, f."csatAt" AS at,
      COALESCE(NULLIF(c."name", ''), c."email") AS "customerName"
    FROM f LEFT JOIN "Customers" c ON c.id::text = f."customerId"
    WHERE f."csatRating" IN ('Good','Bad') AND COALESCE(f."csatComment", '') <> '' AND f."csatAt" >= ${SINCE}
    ORDER BY f."csatAt" DESC LIMIT 6`,
    params,
  });
  return rows.map(r => ({
    ticketId: text(r.ticketId),
    number: num(r.number),
    subject: text(r.subject) || '(no subject)',
    rating: text(r.rating) === 'Bad' ? ('Bad' as const) : ('Good' as const),
    comment: text(r.comment),
    customerName: nullable(r.customerName) ?? 'Unknown customer',
    at: iso(r.at) ?? new Date().toISOString(),
  }));
}

export async function buildReport({ days, teamId, assigneeId }: ReportFilters) {
  const params = [days, teamId, assigneeId];
  const inRange = `f.opened >= ${SINCE}`;
  const [k, d, backlog, channels, priorities, tags, agentRows, feedback] = await Promise.all([
    kpis(params),
    daily(params),
    counts(params, 'status', `f."status" IN ${OPEN}`),
    counts(params, 'channel', inRange),
    counts(params, 'priority', inRange),
    topTags(params),
    agents(params),
    recentFeedback(params),
  ]);
  return {
    kpis: k.current,
    previousKpis: k.previous,
    daily: d,
    backlogByStatus: backlog.map(r => ({ status: r.key, count: r.count })),
    byChannel: channels.map(r => ({ channel: r.key, count: r.count })),
    byPriority: priorities.map(r => ({ priority: r.key, count: r.count })),
    topTags: tags,
    agents: agentRows,
    recentFeedback: feedback,
  };
}
