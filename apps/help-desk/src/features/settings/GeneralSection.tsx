import { useWorkspace } from '../../lib/workspace';
import { Field, Switch } from '../../ui/Form';
import { Card } from '../../ui/Layout';
import { useSaveSettings } from './mutations';
import { BlurInput, ReadOnlyNote, SectionHeader } from './shared';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function GeneralSection() {
  const { settings, isAdmin } = useWorkspace();
  const save = useSaveSettings();
  const locked = !isAdmin;

  return (
    <div>
      <SectionHeader title="General" description="Your company’s details, shown on the Help Center and in emails to customers." />
      {locked && <ReadOnlyNote />}

      <Card padded className="flex flex-col gap-5">
        <Field label="Company name" htmlFor="s-company">
          <BlurInput
            id="s-company"
            key={settings.companyName}
            value={settings.companyName}
            disabled={locked}
            validate={v => (v ? null : 'Add a company name')}
            onCommit={companyName => save.mutate({ companyName })}
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Help Center title" htmlFor="s-hc-title">
            <BlurInput
              id="s-hc-title"
              key={settings.helpCenterTitle}
              value={settings.helpCenterTitle}
              disabled={locked}
              validate={v => (v ? null : 'Add a title')}
              onCommit={helpCenterTitle => save.mutate({ helpCenterTitle })}
            />
          </Field>
          <Field label="Support email" htmlFor="s-email" hint="Where customers can write to you.">
            <BlurInput
              id="s-email"
              type="email"
              key={settings.supportEmail}
              value={settings.supportEmail}
              disabled={locked}
              placeholder="support@yourcompany.com"
              validate={v => (!v || EMAIL.test(v) ? null : 'Enter a valid email address')}
              onCommit={supportEmail => save.mutate({ supportEmail })}
            />
          </Field>
        </div>
        <Field label="Tagline" htmlFor="s-tagline" hint="One line under the Help Center title.">
          <BlurInput
            id="s-tagline"
            key={settings.tagline}
            value={settings.tagline}
            disabled={locked}
            placeholder="How can we help?"
            onCommit={tagline => save.mutate({ tagline })}
          />
        </Field>
      </Card>

      <h3 className="mb-3 mt-8 text-title text-ink">After a ticket is solved</h3>
      <Card className="divide-y divide-line">
        <div className="flex items-center gap-4 px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <label htmlFor="s-csat" className="text-ui font-medium text-ink">
              Ask for a rating
            </label>
            <p className="text-meta text-ink-2">Customers get a one-click Good or Bad survey when their ticket is solved.</p>
          </div>
          <Switch id="s-csat" label="Ask for a rating" checked={settings.csatEnabled} disabled={locked} onCheckedChange={csatEnabled => save.mutate({ csatEnabled })} />
        </div>
        <div className="flex flex-wrap items-center gap-4 px-5 py-4 sm:px-6">
          <div className="min-w-[220px] flex-1">
            <label htmlFor="s-autoclose" className="text-ui font-medium text-ink">
              Close solved tickets automatically
            </label>
            <p className="text-meta text-ink-2">A solved ticket the customer hasn’t replied to is closed and locked after this many days.</p>
          </div>
          <div className="flex items-center gap-2">
            <BlurInput
              id="s-autoclose"
              key={settings.autoCloseDays}
              value={String(settings.autoCloseDays)}
              inputMode="numeric"
              disabled={locked}
              className="tabular w-20 text-right"
              validate={v => (/^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 90 ? null : 'Use 1 to 90 days')}
              onCommit={v => save.mutate({ autoCloseDays: Number(v) })}
            />
            <span className="text-ui text-ink-2">days</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
