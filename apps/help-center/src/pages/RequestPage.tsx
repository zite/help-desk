import { CheckCircle, LockSimple, PaperPlaneTilt, ThumbsDown, ThumbsUp, WarningCircle } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { useAuth } from 'zitejs/auth';
import { Breadcrumbs, Markdown, RequestNumber, SignInGate, StatusBadge } from '../components/common';
import { errorMessage } from '../lib/errors';
import { dateTime, relative } from '../lib/format';
import { useRateRequest, useReplyToRequest } from '../lib/mutations';
import { displayNumber, isTemp, useHelpCenter, useMyRequest, type RequestDetail, type RequestMessage } from '../lib/queries';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { displayNameOf } from '../shell/Header';
import { Container } from '../shell/Layout';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { cn } from '../ui/cn';
import { Textarea } from '../ui/Form';
import { EmptyState, Skeleton } from '../ui/Layout';
import { NotFoundPage } from './NotFoundPage';

function Message({ m, companyName }: { m: RequestMessage; companyName: string }) {
  const fromUs = m.from === 'Agent';
  return (
    <li className={cn('flex gap-3 sm:gap-4', m.pending && 'animate-rise-in')}>
      <Avatar name={m.authorName} size={34} className="mt-0.5" />
      <div className={cn('min-w-0 flex-1 rounded-lg border px-4 py-3.5 sm:px-5', fromUs ? 'border-line bg-card shadow-hairline' : 'border-line bg-sunken')}>
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-ui font-semibold text-ink">{fromUs ? m.authorName : 'You'}</span>
          {fromUs && <span className="text-meta text-ink-3">{companyName} support</span>}
          <span className="ml-auto text-meta text-ink-3" title={dateTime(m.sentAt)}>
            {m.pending ? 'Sending…' : relative(m.sentAt)}
          </span>
        </div>
        <Markdown className="mt-1.5">{m.body}</Markdown>
      </div>
    </li>
  );
}

function Composer({ request, onSent }: { request: RequestDetail; onSent: () => void }) {
  const { user } = useAuth();
  const [body, setBody] = useState('');
  const reply = useReplyToRequest(request.id, { name: displayNameOf(user) });
  const solved = request.status === 'Solved';

  const send = () => {
    const text = body.trim();
    if (!text) return;
    setBody('');
    reply.mutate(text, { onError: () => setBody(prev => prev || text) });
    onSent();
  };

  return (
    <div className="rounded-lg border border-control bg-card shadow-hairline focus-within:border-accent focus-within:ring-[3px] focus-within:ring-accent/20">
      <label htmlFor="reply" className="sr-only">
        Your reply
      </label>
      <Textarea
        id="reply"
        bare
        minRows={3}
        value={body}
        placeholder={solved ? 'Reply to reopen this request' : 'Write a reply'}
        className="px-4 pt-3.5"
        onChange={e => setBody(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            send();
          }
        }}
      />
      <div className="flex items-center gap-3 px-3 pb-3 pt-1">
        <span className="hidden text-meta text-ink-3 sm:inline">{solved ? 'Replying reopens this request.' : 'We’ll get back to you here.'}</span>
        <Button variant="primary" size="sm" className="ml-auto" leading={<PaperPlaneTilt size={15} />} shortcut="mod+enter" disabled={!body.trim()} onClick={send}>
          Send
        </Button>
      </div>
    </div>
  );
}

function Rating({ request }: { request: RequestDetail }) {
  const rate = useRateRequest(request.id);
  const [comment, setComment] = useState('');
  const [commentSent, setCommentSent] = useState(Boolean(request.csat.comment));
  const rating = request.csat.rating;

  if (!rating) {
    return (
      <section className="rounded-lg border border-line bg-card p-5 text-center sm:p-6">
        <h2 className="font-display text-display-sm text-ink">How did we do?</h2>
        <p className="mt-1 text-ui text-ink-2">Your rating goes straight to the team that helped you.</p>
        <div className="mt-4 flex justify-center gap-2">
          <Button variant="secondary" size="md" leading={<ThumbsUp size={16} />} onClick={() => rate.mutate({ rating: 'Good' })}>
            Good
          </Button>
          <Button variant="secondary" size="md" leading={<ThumbsDown size={16} />} onClick={() => rate.mutate({ rating: 'Bad' })}>
            Bad
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-line bg-card p-5 sm:p-6 animate-fade-in">
      <div className="flex items-center gap-2 text-ui font-medium text-ink">
        <CheckCircle size={18} weight="fill" className="text-success" />
        {rating === 'Good' ? 'Thanks, glad we could help.' : 'Thanks for telling us. We’ll look at what went wrong.'}
      </div>
      {commentSent ? (
        request.csat.comment && <p className="mt-2 text-ui text-ink-2">“{request.csat.comment}”</p>
      ) : (
        <form
          className="mt-3 flex flex-col gap-2 sm:flex-row"
          onSubmit={e => {
            e.preventDefault();
            if (!comment.trim()) return;
            setCommentSent(true);
            rate.mutate({ rating, comment: comment.trim() }, { onError: () => setCommentSent(false) });
          }}
        >
          <label htmlFor="csat-comment" className="sr-only">
            Comment
          </label>
          <input
            id="csat-comment"
            value={comment}
            maxLength={2000}
            onChange={e => setComment(e.target.value)}
            placeholder={rating === 'Good' ? 'Anything we did especially well? (optional)' : 'What could we have done better? (optional)'}
            className="h-9 min-w-0 flex-1 rounded-md border border-control bg-card px-3 text-ui text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/20"
          />
          <Button type="submit" variant="secondary" size="md" disabled={!comment.trim()}>
            Send comment
          </Button>
        </form>
      )}
    </section>
  );
}

function ThreadSkeleton() {
  return (
    <div className="mt-8 flex flex-col gap-5">
      {[0, 1].map(i => (
        <div key={i} className="flex gap-4">
          <Skeleton className="h-[34px] w-[34px] rounded-full" />
          <div className="flex-1 rounded-lg border border-line bg-card p-5">
            <Skeleton className="h-3.5 w-1/4" />
            <Skeleton className="mt-3 h-4 w-11/12" />
            <Skeleton className="mt-2 h-4 w-3/4" />
          </div>
        </div>
      ))}
    </div>
  );
}

function Request({ id }: { id: string }) {
  const { data, isLoading, isError, error, refetch } = useMyRequest(id);
  const { data: hc } = useHelpCenter();
  const navigate = useNavigate();
  const endRef = useRef<HTMLDivElement>(null);
  const request = data?.request;
  useDocumentTitle(request?.subject ?? 'Request');

  useEffect(() => {
    if (data?.realId) navigate({ to: '/requests/$id', params: { id: data.realId }, replace: true });
  }, [data?.realId, navigate]);

  if (isTemp(id) && !data) return <NotFoundPage what="request" />;
  if (isError && /not found|404/i.test(error.message)) return <NotFoundPage what="request" />;

  const companyName = hc?.settings.companyName ?? 'Our team';
  const status = request?.status;
  const closed = status === 'Closed';
  const canRate = Boolean(request && (status === 'Solved' || status === 'Closed') && request.csat.enabled && !isTemp(request.id));

  return (
    <Container narrow className="py-10 sm:py-14">
      <Breadcrumbs items={[{ label: 'Help Center', link: { to: '/' } }, { label: 'My requests', link: { to: '/requests' } }, { label: request?.subject ?? 'Request' }]} />

      {isLoading ? (
        <>
          <Skeleton className="mt-6 h-9 w-2/3" />
          <ThreadSkeleton />
        </>
      ) : isError || !request ? (
        <EmptyState
          compact
          title="This request didn’t load"
          description={errorMessage(error, 'Check your connection and try again.')}
          action={
            <Button variant="secondary" onClick={() => refetch()}>
              Try again
            </Button>
          }
        />
      ) : (
        <>
          <header className="mt-6">
            <h1 className="font-display text-[28px] leading-9 text-ink text-balance sm:text-display">{request.subject}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              <StatusBadge status={request.status} />
              {!isTemp(request.id) && <RequestNumber>{displayNumber(request.number)}</RequestNumber>}
              <span className="text-meta text-ink-3">Opened {dateTime(request.openedAt)}</span>
            </div>
          </header>

          {data?.failed && (
            <div className="mt-6 flex flex-col gap-3 rounded-lg border border-danger/30 bg-danger/10 p-4 sm:flex-row sm:items-center" role="alert">
              <WarningCircle size={20} className="shrink-0 text-danger" />
              <p className="flex-1 text-ui text-ink">We couldn’t send this request: {data.failed}. Your words are saved.</p>
              <Button asChild variant="secondary" size="sm">
                <Link to="/requests/new">Edit and try again</Link>
              </Button>
            </div>
          )}

          <ol className="mt-8 flex flex-col gap-5">
            {request.messages.map(m => (
              <Message key={m.id} m={m} companyName={companyName} />
            ))}
          </ol>
          <div ref={endRef} />

          <div className="mt-8 flex flex-col gap-5">
            {canRate && <Rating request={request} />}
            {closed ? (
              <div className="flex flex-col items-start gap-3 rounded-lg border border-line bg-sunken p-5 sm:flex-row sm:items-center">
                <LockSimple size={20} className="shrink-0 text-ink-3" />
                <p className="flex-1 text-ui text-ink-2">This request is closed. If you still need help, submit a new request and we’ll pick it up.</p>
                <Button asChild variant="primary" size="sm">
                  <Link to="/requests/new">Submit a new request</Link>
                </Button>
              </div>
            ) : (
              !data?.failed && !isTemp(request.id) && <Composer request={request} onSent={() => window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 30)} />
            )}
            {isTemp(request.id) && !data?.failed && <p className="text-meta text-ink-3">Sending your request…</p>}
          </div>
        </>
      )}
    </Container>
  );
}

export function RequestPage() {
  const { id = '' } = useParams({ strict: false });
  const { user, isLoading } = useAuth();
  if (isLoading)
    return (
      <Container narrow className="py-14">
        <ThreadSkeleton />
      </Container>
    );
  if (!user) return <SignInGate what="see this request" />;
  return <Request key={id} id={id} />;
}
