const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export function initials(name: string | null | undefined) {
  if (!name) return '?';
  const parts = name.trim().split(/[\s@._-]+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** "now", "5m", "3h", "Yesterday", "Mon", "Mar 4". Compact, for list rows. */
export function timeAgo(iso: string | null | undefined) {
  if (!iso) return '';
  const t = new Date(iso).getTime();
  const diff = Date.now() - t;
  if (diff < MIN) return 'now';
  if (diff < HOUR) return `${Math.floor(diff / MIN)}m`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}h`;
  if (diff < 2 * DAY) return 'Yesterday';
  if (diff < 6 * DAY) return new Date(t).toLocaleDateString(undefined, { weekday: 'short' });
  return shortDate(iso);
}

/** "5 minutes ago", for prose. */
export function relative(iso: string | null | undefined) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const abs = Math.abs(diff);
  const fmt = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;
  const text = abs < MIN ? 'moments' : abs < HOUR ? fmt(Math.round(abs / MIN), 'minute') : abs < DAY ? fmt(Math.round(abs / HOUR), 'hour') : fmt(Math.round(abs / DAY), 'day');
  if (abs < MIN) return 'just now';
  return diff >= 0 ? `${text} ago` : `in ${text}`;
}

export function shortDate(value: string | null | undefined) {
  if (!value) return '';
  const d = new Date(value);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(undefined, sameYear ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
}

export function dateTime(iso: string | null | undefined) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${shortDate(iso)}, ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;
}

export function clockTime(iso: string | null | undefined) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/** Minutes as "45m", "3h 20m", "2d 4h". */
export function duration(mins: number | null | undefined) {
  if (mins == null || !Number.isFinite(mins)) return '—';
  const m = Math.max(0, Math.round(mins));
  if (m < 60) return `${m}m`;
  if (m < 60 * 24) {
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r ? `${h}h ${r}m` : `${h}h`;
  }
  const d = Math.floor(m / (60 * 24));
  const h = Math.floor((m % (60 * 24)) / 60);
  return h ? `${d}d ${h}h` : `${d}d`;
}

/** Signed distance to a due time, in compact form: "2h 10m" left or "15m" over. */
export function untilLabel(iso: string) {
  const diffMin = (new Date(iso).getTime() - Date.now()) / MIN;
  return { overdue: diffMin < 0, label: duration(Math.abs(diffMin)), minutes: diffMin };
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n.toLocaleString()} ${n === 1 ? one : many}`;
}

export function percent(part: number, whole: number) {
  if (!whole) return '—';
  return `${Math.round((part / whole) * 100)}%`;
}

export function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export function firstName(name: string | null | undefined) {
  return (name ?? '').trim().split(/\s+/)[0] ?? '';
}
