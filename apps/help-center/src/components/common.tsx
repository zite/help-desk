import { ArrowRight, CaretRight, ChatsCircle, FileText } from '@phosphor-icons/react';
import { Fragment, useEffect, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import { Link, type LinkOptions } from '@tanstack/react-router';
import remarkGfm from 'remark-gfm';
import { loginWithRedirect } from 'zitejs/auth';
import type { ArticleSummary, RequestStatus } from '../lib/queries';
import { Button } from '../ui/Button';
import { Badge, type Tone } from '../ui/Chip';
import { cn } from '../ui/cn';
import { Skeleton } from '../ui/Layout';

export type Crumb = { label: string; link?: LinkOptions };

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 flex-wrap items-center gap-1 text-meta text-ink-3">
      {items.map((item, i) => (
        <Fragment key={`${item.label}-${i}`}>
          {i > 0 && <CaretRight size={11} className="shrink-0" />}
          {item.link ? (
            <Link {...item.link} className="rounded-xs hover:text-ink hover:underline">
              {item.label}
            </Link>
          ) : (
            <span className="truncate text-ink-2">{item.label}</span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}

export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn('prose-desk', className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children: c }) => {
            const external = Boolean(href && /^https?:/i.test(href) && !href.startsWith(window.location.origin));
            return (
              <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer noopener' : undefined}>
                {c}
              </a>
            );
          },
          table: ({ children: c }) => (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-ui [&_td]:border-t [&_td]:border-line [&_td]:px-3 [&_td]:py-2 [&_th]:bg-sunken [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-semibold">{c}</table>
            </div>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

/** A list of article links: title, excerpt, optional category. */
export function ArticleList({ articles, showCategory, className }: { articles: ArticleSummary[]; showCategory?: boolean; className?: string }) {
  return (
    <ul className={cn('divide-y divide-line overflow-hidden rounded-lg border border-line bg-card shadow-hairline', className)}>
      {articles.map(a => (
        <li key={a.id}>
          <Link to="/a/$slug" params={{ slug: a.slug }} className="group flex items-start gap-3 px-5 py-4 transition-colors hover:bg-hover">
            <FileText size={18} className="mt-0.5 shrink-0 text-ink-3 group-hover:text-accent" />
            <div className="min-w-0 flex-1">
              <div className="text-body font-medium text-ink group-hover:text-accent">{a.title}</div>
              {a.excerpt && <p className="mt-0.5 line-clamp-2 text-ui text-ink-2">{a.excerpt}</p>}
              {showCategory && a.categoryName && <div className="mt-1.5 text-meta text-ink-3">{a.categoryName}</div>}
            </div>
            <CaretRight size={14} className="mt-1.5 shrink-0 text-ink-3" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ArticleListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="divide-y divide-line rounded-lg border border-line bg-card">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex gap-3 px-5 py-4">
          <Skeleton className="h-[18px] w-[18px]" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4" style={{ width: `${45 + ((i * 29) % 35)}%` }} />
            <Skeleton className="h-3.5" style={{ width: `${60 + ((i * 17) % 30)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** The band that hands off from reading to asking. */
export function StillNeedHelp({ title = 'Still need help?', description = 'Tell us what’s going on and someone from our team will get back to you.', className }: { title?: string; description?: string; className?: string }) {
  return (
    <section className={cn('flex flex-col gap-4 rounded-lg border border-line bg-sunken px-6 py-6 sm:flex-row sm:items-center sm:px-8', className)}>
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-selected text-accent">
        <ChatsCircle size={22} weight="duotone" />
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-display-sm text-ink">{title}</h2>
        <p className="mt-1 text-body text-ink-2 text-pretty">{description}</p>
      </div>
      <Button asChild variant="primary" size="md" trailing={<ArrowRight size={15} />}>
        <Link to="/requests/new">Submit a request</Link>
      </Button>
    </section>
  );
}

const STATUS_TONE: Record<RequestStatus, Tone> = {
  Received: 'info',
  'Awaiting our reply': 'accent',
  'Awaiting your reply': 'warning',
  Solved: 'success',
  Closed: 'neutral',
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  return (
    <Badge tone={STATUS_TONE[status]} dot>
      {status}
    </Badge>
  );
}

export function RequestNumber({ children }: { children: ReactNode }) {
  return <span className="font-mono text-[12.5px] text-ink-3">{children}</span>;
}

/** Shown while a signed-out visitor is sent to sign in. */
export function SignInGate({ what }: { what: string }) {
  useEffect(() => {
    loginWithRedirect({ redirectUrl: window.location.href });
  }, []);
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-5 py-24 text-center animate-rise-in">
      <h1 className="font-display text-display-sm text-ink">Sign in to {what}</h1>
      <p className="mt-2 text-body text-ink-2">We’re taking you to the sign-in page now.</p>
      <Button variant="primary" size="md" className="mt-6" onClick={() => loginWithRedirect({ redirectUrl: window.location.href })}>
        Continue to sign in
      </Button>
    </div>
  );
}
