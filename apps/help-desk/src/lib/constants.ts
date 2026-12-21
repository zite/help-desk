export const STATUSES = ['New', 'Open', 'Pending', 'On hold', 'Solved', 'Closed'] as const;
export type Status = (typeof STATUSES)[number];

/** Statuses that still need something from the team. */
export const OPEN_STATUSES: Status[] = ['New', 'Open', 'Pending', 'On hold'];
export const DONE_STATUSES: Status[] = ['Solved', 'Closed'];

export const PRIORITIES = ['Urgent', 'High', 'Normal', 'Low'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const CHANNELS = ['Email', 'Help center', 'Chat', 'Phone'] as const;
export type Channel = (typeof CHANNELS)[number];

export const TIERS = ['Standard', 'Business', 'Enterprise'] as const;
export type Tier = (typeof TIERS)[number];

export const STATUS_HINT: Record<Status, string> = {
  New: 'No reply yet',
  Open: 'Needs a reply from us',
  Pending: 'Waiting on the customer',
  'On hold': 'Waiting on a third party',
  Solved: 'Resolved, can reopen',
  Closed: 'Locked',
};

/** A catalogue of colours tags can take; muted so a row of tags never shouts. */
export const TAG_COLORS = ['#2f7d73', '#b5662a', '#5a6fb3', '#a24f6f', '#6d8a2f', '#8a6a3c', '#3f7fa6', '#9a5aa0', '#c08a1f', '#6b6760'];

export const SNOOZE_OPTIONS = [
  { label: 'Later today', hint: '3 hours', at: () => new Date(Date.now() + 3 * 3600_000) },
  { label: 'Tomorrow', hint: '9:00', at: () => atNine(1) },
  { label: 'In 3 days', hint: '9:00', at: () => atNine(3) },
  { label: 'Next week', hint: 'Mon 9:00', at: () => nextMonday() },
];

function atNine(daysAhead: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(9, 0, 0, 0);
  return d;
}

function nextMonday() {
  const d = new Date();
  const add = ((8 - d.getDay()) % 7) || 7;
  d.setDate(d.getDate() + add);
  d.setHours(9, 0, 0, 0);
  return d;
}
