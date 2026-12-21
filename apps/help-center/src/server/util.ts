/** Unset text columns come back as '' or null; both mean "no value". */
export function nullable(v: unknown): string | null {
  if (v == null) return null;
  const s = String(v);
  return s === '' ? null : s;
}

export function text(v: unknown): string {
  return v == null ? '' : String(v);
}

export function iso(v: unknown): string | null {
  if (v == null || v === '') return null;
  const d = v instanceof Date ? v : new Date(String(v));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function parseTags(v: unknown): string[] {
  return text(v)
    .split(',')
    .map(t => t.trim().toLowerCase())
    .filter(Boolean);
}

export function joinTags(tags: string[]): string {
  return [...new Set(tags.map(t => t.trim().toLowerCase()).filter(Boolean))].join(',');
}

/** A one-line preview of a message for list rows. */
export function previewOf(body: string) {
  return body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_`~\[\]()!-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180);
}
