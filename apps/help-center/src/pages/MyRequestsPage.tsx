import { CaretRight, Tray } from '@phosphor-icons/react';
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useAuth } from 'zitejs/auth';
import { Breadcrumbs, RequestNumber, SignInGate, StatusBadge } from '../components/common';
import { errorMessage } from '../lib/errors';
import { timeAgo } from '../lib/format';
import { displayNumber, isTemp, useMyRequests, type RequestRow } from '../lib/queries';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { Container } from '../shell/Layout';
import { Button } from '../ui/Button';
import { EmptyState, ListSkeleton } from '../ui/Layout';
import { Tabs } from '../ui/Tabs';

type Filter = 'open' | 'solved';
const isDone = (r: RequestRow) => r.status === 'Solved' || r.status === 'Closed';

function RequestList({ rows }: { rows: RequestRow[] }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-card shadow-hairline">
      {rows.map(r => (
        <li key={r.id}>
          <Link to="/requests/$id" params={{ id: r.id }} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-hover">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-body font-medium text-ink group-hover:text-accent">{r.subject}</span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                {!isTemp(r.id) && <RequestNumber>{displayNumber(r.number)}</RequestNumber>}
                <span className="text-meta text-ink-3">Updated {timeAgo(r.lastMessageAt)}</span>
                <span className="sm:hidden">
                  <StatusBadge status={r.status} />
                </span>
              </div>
            </div>
            <span className="hidden sm:block">
              <StatusBadge status={r.status} />
            </span>
            <CaretRight size={14} className="shrink-0 text-ink-3" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Requests() {
  const { data, isLoading, isError, error, refetch } = useMyRequests();
  const [filter, setFilter] = useState<Filter>('open');
  const all = data?.requests ?? [];
  const open = all.filter(r => !isDone(r));
  const solved = all.filter(isDone);
  const rows = filter === 'open' ? open : solved;

  if (isLoading) return <ListSkeleton rows={5} className="rounded-lg border border-line bg-card" />;
  if (isError)
    return (
      <EmptyState
        compact
        title="Your requests didn’t load"
        description={errorMessage(error, 'Check your connection and try again.')}
        action={
          <Button variant="secondary" onClick={() => refetch()}>
            Try again
          </Button>
        }
      />
    );
  if (all.length === 0)
    return (
      <div className="rounded-lg border border-line bg-card">
        <EmptyState
          icon={<Tray size={22} weight="duotone" />}
          title="No requests yet"
          description="When you ask us something, it shows up here so you can follow along and reply."
          action={
            <Button asChild variant="primary">
              <Link to="/requests/new">Submit a request</Link>
            </Button>
          }
        />
      </div>
    );

  return (
    <>
      <div className="mb-4 border-b border-line">
        <Tabs
          value={filter}
          onChange={v => setFilter(v as Filter)}
          items={[
            { value: 'open', label: 'Open', count: open.length },
            { value: 'solved', label: 'Solved', count: solved.length },
          ]}
        />
      </div>
      {rows.length ? (
        <RequestList rows={rows} />
      ) : (
        <div className="rounded-lg border border-line bg-card">
          <EmptyState
            compact
            title={filter === 'open' ? 'Nothing open' : 'Nothing solved yet'}
            description={filter === 'open' ? 'Every request you’ve sent has been solved.' : 'Requests we’ve solved for you will appear here.'}
          />
        </div>
      )}
    </>
  );
}

export function MyRequestsPage() {
  const { user, isLoading } = useAuth();
  useDocumentTitle('My requests');
  return (
    <Container className="py-10 sm:py-14">
      <Breadcrumbs items={[{ label: 'Help Center', link: { to: '/' } }, { label: 'My requests' }]} />
      <div className="mt-6 flex flex-wrap items-end gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[30px] leading-9 text-ink sm:text-display">My requests</h1>
          <p className="mt-1.5 text-body text-ink-2">Everything you’ve asked us, and where it stands.</p>
        </div>
        {user && (
          <Button asChild variant="primary">
            <Link to="/requests/new">Submit a request</Link>
          </Button>
        )}
      </div>
      <div className="mt-8">{isLoading ? <ListSkeleton rows={4} className="rounded-lg border border-line bg-card" /> : user ? <Requests /> : <SignInGate what="see your requests" />}</div>
    </Container>
  );
}
