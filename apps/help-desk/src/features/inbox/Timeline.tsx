import { LockSimple } from '@phosphor-icons/react';
import { Fragment, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { clockTime, dateTime, relative } from '../../lib/format';
import type { Message } from '../../lib/types';
import { Avatar } from '../../ui/Avatar';
import { cn } from '../../ui/cn';

type Item = Message & { pending?: boolean };

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}

export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-desk">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a: props => <a {...props} target="_blank" rel="noreferrer" /> }}>
        {children}
      </ReactMarkdown>
    </div>
  );
}

/**
 * The conversation as one timeline: messages as cards, internal notes in amber,
 * and changes ("Maya set status to Pending") as quiet one-line entries.
 */
export function Timeline({ messages, customerName }: { messages: Item[]; customerName: string }) {
  const end = useRef<HTMLDivElement>(null);
  const count = messages.length;
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [count]);

  let lastDay = '';
  return (
    <div className="flex flex-col gap-3 px-5 pb-6 pt-4 sm:px-8">
      {messages.map(m => {
        const day = dayLabel(m.sentAt);
        const divider = day !== lastDay;
        lastDay = day;
        return (
          <Fragment key={m.id}>
            {divider && (
              <div className="my-1 flex items-center gap-3 text-micro font-semibold uppercase text-ink-3">
                <span className="h-px flex-1 bg-line" />
                {day}
                <span className="h-px flex-1 bg-line" />
              </div>
            )}
            {m.kind === 'Event' ? <EventLine m={m} /> : <MessageCard m={m} customerName={customerName} />}
          </Fragment>
        );
      })}
      <div ref={end} />
    </div>
  );
}

function EventLine({ m }: { m: Item }) {
  return (
    <div className="flex items-center gap-2 pl-[52px] text-meta text-ink-3">
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-line-strong" />
      <span className="min-w-0 truncate">{m.body}</span>
      <span className="shrink-0" title={dateTime(m.sentAt)}>
        · {clockTime(m.sentAt)}
      </span>
    </div>
  );
}

function MessageCard({ m, customerName }: { m: Item; customerName: string }) {
  const note = m.kind === 'Note';
  const fromCustomer = m.authorType === 'Customer';
  const name = m.authorName || (fromCustomer ? customerName : 'Agent');
  return (
    <article className={cn('flex gap-3 animate-rise-in', m.pending && 'opacity-70')}>
      <Avatar name={name} size={36} className="mt-0.5" />
      <div
        className={cn(
          'min-w-0 flex-1 rounded-lg border px-4 py-3',
          note ? 'border-note-line bg-note' : fromCustomer ? 'border-line bg-card' : 'border-line bg-paper',
        )}
      >
        <header className="mb-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-ui font-semibold text-ink">{name}</span>
          {note ? (
            <span className="inline-flex items-center gap-1 text-meta font-medium text-note-ink">
              <LockSimple size={13} weight="bold" /> Internal note
            </span>
          ) : (
            <span className="text-meta text-ink-3">{fromCustomer ? 'Customer' : 'Replied'}</span>
          )}
          <span className="ml-auto text-meta text-ink-3" title={dateTime(m.sentAt)}>
            {m.pending ? 'Sending…' : relative(m.sentAt)}
          </span>
        </header>
        <Markdown>{m.body}</Markdown>
      </div>
    </article>
  );
}
