import { Buildings, EnvelopeSimple, MapPin, Phone, ThumbsDown, ThumbsUp } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
import { inboxLink } from '../../lib/links';
import { StatusGlyph, ticketRef } from '../../glyphs';
import { timeAgo } from '../../lib/format';
import { useTicket } from '../../lib/queries';
import { Avatar } from '../../ui/Avatar';
import { Badge } from '../../ui/Chip';
import { Eyebrow, Skeleton } from '../../ui/Layout';

const TIER_TONE = { Enterprise: 'accent', Business: 'info', Standard: 'neutral' } as const;

/** Who you're talking to, at a glance: the person, their company, and what else they've asked. */
export function CustomerPanel({ ticketId }: { ticketId: string }) {
  const { data } = useTicket(ticketId);
  if (!data) {
    return (
      <div className="flex flex-col gap-3 p-5">
        <Skeleton className="h-14 w-14 rounded-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="mt-4 h-24 w-full rounded-lg" />
      </div>
    );
  }
  const { customer, organization, otherTickets, ticket } = data;
  const name = customer?.name || ticket.customerName;

  return (
    <div className="flex flex-col gap-5 p-5 animate-fade-in">
      <section>
        <Avatar name={name} size={52} />
        <Link to="/customers/$id" params={{ id: customer?.id ?? '' }} disabled={!customer} className="mt-3 block text-title font-semibold text-ink hover:text-accent">
          {name}
        </Link>
        {customer?.title && <p className="text-ui text-ink-2">{customer.title}</p>}
        <ul className="mt-3 flex flex-col gap-1.5 text-ui text-ink-2">
          {(customer?.email || ticket.customerEmail) && (
            <li className="flex min-w-0 items-center gap-2">
              <EnvelopeSimple size={16} className="shrink-0 text-ink-3" />
              <a href={`mailto:${customer?.email || ticket.customerEmail}`} className="truncate hover:text-ink">
                {customer?.email || ticket.customerEmail}
              </a>
            </li>
          )}
          {customer?.phone && (
            <li className="flex items-center gap-2">
              <Phone size={16} className="shrink-0 text-ink-3" />
              {customer.phone}
            </li>
          )}
          {customer?.location && (
            <li className="flex items-center gap-2">
              <MapPin size={16} className="shrink-0 text-ink-3" />
              {customer.location}
            </li>
          )}
        </ul>
      </section>

      {organization && (
        <section className="rounded-lg border border-line bg-card p-4">
          <div className="flex items-center gap-2">
            <Buildings size={18} className="text-ink-3" />
            <Link to="/organizations/$id" params={{ id: organization.id }} className="min-w-0 flex-1 truncate text-ui font-semibold text-ink hover:text-accent">
              {organization.name}
            </Link>
            <Badge tone={TIER_TONE[organization.tier as keyof typeof TIER_TONE] ?? 'neutral'}>{organization.tier}</Badge>
          </div>
          {organization.domain && <p className="mt-1 text-meta text-ink-3">{organization.domain}</p>}
          {organization.notes && <p className="mt-2.5 rounded-md bg-sunken px-3 py-2 text-meta text-ink-2">{organization.notes}</p>}
        </section>
      )}

      {customer?.notes && (
        <section>
          <Eyebrow className="mb-1.5">Notes</Eyebrow>
          <p className="text-ui text-ink-2">{customer.notes}</p>
        </section>
      )}

      {ticket.csatRating && (
        <section>
          <Eyebrow className="mb-1.5">Rating on this ticket</Eyebrow>
          <div className="flex items-start gap-2">
            {ticket.csatRating === 'Good' ? <ThumbsUp size={18} weight="fill" className="mt-0.5 text-success" /> : <ThumbsDown size={18} weight="fill" className="mt-0.5 text-danger" />}
            <div className="text-ui text-ink-2">
              <span className="font-medium text-ink">{ticket.csatRating}</span>
              {data.csatComment && <p className="mt-0.5">“{data.csatComment}”</p>}
            </div>
          </div>
        </section>
      )}

      <section>
        <Eyebrow className="mb-2">Other tickets · {otherTickets.length}</Eyebrow>
        {otherTickets.length === 0 ? (
          <p className="text-ui text-ink-3">This is their first ticket.</p>
        ) : (
          <ul className="-mx-2 flex flex-col">
            {otherTickets.slice(0, 8).map(t => (
              <li key={t.id}>
                <Link {...inboxLink('all', t.id)} className="flex items-start gap-2 rounded-md px-2 py-2 hover:bg-hover">
                  <StatusGlyph status={t.status} className="mt-0.5" />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-ui text-ink">{t.subject}</span>
                    <span className="text-meta text-ink-3">
                      {ticketRef(t.number)} · {t.status} · {timeAgo(t.lastMessageAt ?? t.createdAt)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
