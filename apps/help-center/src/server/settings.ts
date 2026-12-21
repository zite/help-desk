import { zite } from 'zitejs/db';
import { text } from './util';

export type HelpCenterSettings = {
  companyName: string;
  helpCenterTitle: string;
  tagline: string;
  supportEmail: string | null;
  csatEnabled: boolean;
};

export async function loadSettings(): Promise<HelpCenterSettings> {
  const { rows } = await zite.sql({
    query: `SELECT "companyName", "helpCenterTitle", "tagline", "supportEmail", "csatEnabled" FROM "Settings" ORDER BY created_at ASC LIMIT 1`,
  });
  const s = rows[0] ?? {};
  const companyName = text(s.companyName).trim() || 'Our team';
  return {
    companyName,
    helpCenterTitle: text(s.helpCenterTitle).trim() || 'Help Center',
    tagline: text(s.tagline).trim() || 'Answers to common questions, guides and a direct line to our support team.',
    supportEmail: text(s.supportEmail).trim() || null,
    // CSAT is on unless an admin turned it off.
    csatEnabled: s.csatEnabled !== false,
  };
}
