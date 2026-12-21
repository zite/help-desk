import { FileText, Lightbulb } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useDebounce } from 'use-debounce';
import { useAuth } from 'zitejs/auth';
import { Breadcrumbs, SignInGate } from '../components/common';
import { loadDraft, saveDraft, submitRequest, type RequestDraft, type Topic } from '../lib/mutations';
import { useArticleSearch, useHelpCenter } from '../lib/queries';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { displayNameOf } from '../shell/Header';
import { Container } from '../shell/Layout';
import { Button } from '../ui/Button';
import { Field, Input, Select, Textarea } from '../ui/Form';
import { Skeleton } from '../ui/Layout';

const TOPICS: { value: Topic | ''; label: string }[] = [
  { value: '', label: 'Choose one (optional)' },
  { value: 'billing', label: 'Billing' },
  { value: 'technical', label: 'Technical problem' },
  { value: 'howto', label: 'How-to' },
  { value: 'other', label: 'Other' },
];

function Deflection({ subject }: { subject: string }) {
  const [term] = useDebounce(subject.trim(), 300);
  const { data } = useArticleSearch(term, 3);
  const hits = term.length >= 3 ? (data?.results ?? []).slice(0, 3) : [];
  if (hits.length === 0) return null;
  return (
    <div className="rounded-lg border border-line bg-sunken p-4 animate-rise-in" aria-live="polite">
      <div className="mb-2 flex items-center gap-2 text-ui font-medium text-ink">
        <Lightbulb size={16} className="text-accent" />
        These might answer it
      </div>
      <ul className="flex flex-col">
        {hits.map(a => (
          <li key={a.id}>
            <Link to="/a/$slug" params={{ slug: a.slug }} target="_blank" className="group flex items-start gap-2.5 rounded-md px-2 py-2 hover:bg-card">
              <FileText size={16} className="mt-0.5 shrink-0 text-ink-3" />
              <span className="min-w-0">
                <span className="block text-ui font-medium text-ink group-hover:text-accent">{a.title}</span>
                {a.excerpt && <span className="line-clamp-1 text-meta text-ink-2">{a.excerpt}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NewRequestForm() {
  const { user } = useAuth();
  const { data } = useHelpCenter();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [initial] = useState(() => loadDraft());
  const [subject, setSubject] = useState(initial?.subject ?? '');
  const [body, setBody] = useState(initial?.body ?? '');
  const [topic, setTopic] = useState<Topic | ''>(initial?.topic === 'other' ? '' : (initial?.topic ?? ''));
  const [tried, setTried] = useState(false);

  useEffect(() => {
    saveDraft(subject || body ? { subject, body, topic: topic || 'other' } : null);
  }, [subject, body, topic]);

  const subjectError = tried && !subject.trim() ? 'Add a short summary' : null;
  const bodyError = tried && !body.trim() ? 'Tell us a little more' : null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!subject.trim() || !body.trim()) return;
    const draft: RequestDraft = { subject, body, topic: topic || 'other' };
    const tmpId = submitRequest(qc, draft, { name: displayNameOf(user) });
    navigate({ to: '/requests/$id', params: { id: tmpId } });
  };

  return (
    <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="flex flex-col gap-5">
        <Field label="Subject" htmlFor="subject" error={subjectError}>
          <Input id="subject" value={subject} invalid={Boolean(subjectError)} maxLength={300} autoFocus placeholder="A short summary, e.g. “Can’t update my card”" onChange={e => setSubject(e.target.value)} className="h-11 text-body" />
        </Field>
        <Deflection subject={subject} />
        <Field label="What’s this about?" htmlFor="topic">
          <Select id="topic" value={topic} onChange={e => setTopic(e.target.value as Topic | '')} className="sm:max-w-[280px]">
            {TOPICS.map(t => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Description" htmlFor="body" error={bodyError} hint="Include what you expected, what happened instead and any steps to reproduce it.">
          <Textarea
            id="body"
            value={body}
            minRows={7}
            maxLength={20000}
            className={bodyError ? 'border-danger' : undefined}
            onChange={e => setBody(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(e);
            }}
          />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="primary" size="lg" shortcut="mod+enter">
            Submit request
          </Button>
          <Button asChild variant="ghost" size="lg">
            <Link to="/">Cancel</Link>
          </Button>
        </div>
      </div>

      <aside className="flex flex-col gap-4 text-ui text-ink-2 lg:pt-7">
        <div className="rounded-lg border border-line bg-card p-5">
          <h2 className="text-title font-semibold text-ink">What happens next</h2>
          <ol className="mt-3 flex list-decimal flex-col gap-2 pl-4 marker:text-ink-3">
            <li>Your request reaches our support team right away.</li>
            <li>We reply here, in your requests, and you can answer back.</li>
            <li>Once it’s sorted, we mark it solved. Reply any time to reopen it.</li>
          </ol>
        </div>
        <p className="px-1 text-meta text-ink-3">
          Signed in as {user?.email}
          {data?.settings.supportEmail ? <> · You can also write to {data.settings.supportEmail}</> : null}
        </p>
      </aside>
    </form>
  );
}

export function NewRequestPage() {
  const { user, isLoading } = useAuth();
  useDocumentTitle('Submit a request');
  return (
    <Container className="py-10 sm:py-14">
      <Breadcrumbs items={[{ label: 'Help Center', link: { to: '/' } }, { label: 'Submit a request' }]} />
      <h1 className="mt-6 font-display text-[30px] leading-9 text-ink sm:text-display">Submit a request</h1>
      <p className="mt-1.5 max-w-2xl text-body text-ink-2">Tell us what’s going on. A person on our team reads every request.</p>
      <div className="mt-8">
        {isLoading ? (
          <div className="flex max-w-[640px] flex-col gap-5">
            <Skeleton className="h-11" />
            <Skeleton className="h-9 w-1/2" />
            <Skeleton className="h-40" />
          </div>
        ) : user ? (
          <NewRequestForm />
        ) : (
          <SignInGate what="submit a request" />
        )}
      </div>
    </Container>
  );
}
