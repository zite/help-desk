import { ArrowLeft, EnvelopeSimple, MapPin, Phone, Plus, Trash, UserCircle } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { toast } from 'sonner';
import { useConfirm } from '../../lib/confirm';
import { plural } from '../../lib/format';
import { useScopedTickets } from '../../lib/queries';
import { useAppActions } from '../../shell/actions';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { Card, EmptyState, FactRow, Page, PageBody, Section, Skeleton } from '../../ui/Layout';
import { CsatSummary, InlineNotes, InlineText, OrganizationPicker, TicketList, TierBadge } from './parts';
import { useCustomer, useDeleteCustomer, useUpdateCustomer } from './queries';

export function CustomerPage() {
  const { id = '' } = useParams({ strict: false });
  const navigate = useNavigate();
  const confirm = useConfirm();
  const { openNewTicket } = useAppActions();
  const { data, isLoading, error } = useCustomer(id);
  const tickets = useScopedTickets({ customerId: id });
  const update = useUpdateCustomer(id);
  const remove = useDeleteCustomer();

  const back = (
    <Link to="/customers" className="inline-flex items-center gap-1.5 text-meta text-ink-3 hover:text-ink">
      <ArrowLeft size={14} />
      Customers
    </Link>
  );

  if (isLoading) return <CustomerSkeleton back={back} />;
  if (!data || error) {
    return (
      <Page>
        <PageBody narrow>
          {back}
          <EmptyState
            icon={<UserCircle size={22} weight="duotone" />}
            title="Customer not found"
            description="They may have been deleted, or the link is wrong."
            action={
              <Button variant="secondary" onClick={() => navigate({ to: '/customers' })}>
                Back to customers
              </Button>
            }
          />
        </PageBody>
      </Page>
    );
  }

  const c = data.customer;
  const ticketCount = tickets.data?.tickets.length ?? c.totalTickets;
  const newTicket = () => openNewTicket({ customerId: c.id, customerName: c.name });

  const onDelete = async () => {
    const ok = await confirm({
      title: `Delete ${c.name}?`,
      description: 'Their profile and notes are removed. This can’t be undone.',
      confirmLabel: 'Delete customer',
      destructive: true,
    });
    if (!ok) return;
    remove.mutate(c.id, { onSuccess: () => toast.success(`${c.name} deleted`) });
    navigate({ to: '/customers' });
  };

  return (
    <Page>
      <PageBody narrow className="pt-6 sm:pt-8">
        <div className="mb-5">{back}</div>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex min-w-0 flex-col gap-8">
            <header className="flex items-start gap-4 sm:gap-5">
              <Avatar name={c.name} size={64} />
              <div className="min-w-0 flex-1">
                <h1 className="truncate font-display text-[28px] leading-9 text-ink sm:text-display">{c.name}</h1>
                {(c.title || c.organizationName) && (
                  <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-body text-ink-2">
                    {c.title && <span>{c.title}</span>}
                    {c.title && c.organizationName && <span className="text-ink-3">·</span>}
                    {c.organizationName && c.organizationId && (
                      <Link to="/organizations/$id" params={{ id: c.organizationId }} className="text-accent hover:underline">
                        {c.organizationName}
                      </Link>
                    )}
                    {c.tier && <TierBadge tier={c.tier} className="ml-1" />}
                  </div>
                )}
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-ui text-ink-2">
                  {c.email && (
                    <a href={`mailto:${c.email}`} className="inline-flex min-w-0 items-center gap-1.5 hover:text-ink">
                      <EnvelopeSimple size={16} className="shrink-0 text-ink-3" />
                      <span className="truncate">{c.email}</span>
                    </a>
                  )}
                  {c.phone && (
                    <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1.5 hover:text-ink">
                      <Phone size={16} className="text-ink-3" />
                      {c.phone}
                    </a>
                  )}
                  {c.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={16} className="text-ink-3" />
                      {c.location}
                    </span>
                  )}
                </div>
              </div>
            </header>

            <Section
              title="Tickets"
              count={ticketCount || undefined}
              description={c.openTickets ? `${c.openTickets} open` : undefined}
              action={
                <Button variant="ghost" size="sm" leading={<Plus size={15} />} onClick={newTicket} className="lg:hidden">
                  New ticket
                </Button>
              }
            >
              <TicketList
                tickets={tickets.data?.tickets}
                loading={tickets.isLoading}
                emptyAction={
                  <Button variant="secondary" leading={<Plus size={16} />} onClick={newTicket}>
                    New ticket
                  </Button>
                }
              />
            </Section>

            {data.csat.good + data.csat.bad > 0 && (
              <Section title="Satisfaction">
                <CsatSummary good={data.csat.good} bad={data.csat.bad} />
              </Section>
            )}
          </div>

          <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
            <Card padded className="flex flex-col gap-1">
              <Button variant="primary" leading={<Plus size={16} />} onClick={newTicket} className="mb-3 w-full">
                New ticket
              </Button>
              <FactRow label="Name">
                <InlineText label="Name" value={c.name} required placeholder="Add name" onSave={v => update.mutate({ name: v })} />
              </FactRow>
              <FactRow label="Email">
                <InlineText label="Email" type="email" value={c.email} required placeholder="Add email" onSave={v => update.mutate({ email: v.toLowerCase() })} />
              </FactRow>
              <FactRow label="Organization">
                <OrganizationPicker value={c.organizationId} onChange={orgId => update.mutate({ organizationId: orgId })} />
              </FactRow>
              <FactRow label="Title">
                <InlineText label="Title" value={c.title} placeholder="Add title" onSave={v => update.mutate({ title: v })} />
              </FactRow>
              <FactRow label="Phone">
                <InlineText label="Phone" type="tel" value={c.phone} placeholder="Add phone" onSave={v => update.mutate({ phone: v })} />
              </FactRow>
              <FactRow label="Location">
                <InlineText label="Location" value={c.location} placeholder="Add location" onSave={v => update.mutate({ location: v })} />
              </FactRow>
              <div className="mt-3 flex flex-col gap-1.5">
                <div className="text-ui text-ink-3">Notes</div>
                <InlineNotes value={c.notes} onSave={v => update.mutate({ notes: v })} />
              </div>
            </Card>
            <div className="px-1 text-meta text-ink-3">
              {plural(c.totalTickets, 'ticket')} · customer since {new Date(c.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
            </div>
            {c.totalTickets === 0 && ticketCount === 0 && (
              <Button variant="ghost" size="sm" leading={<Trash size={15} />} onClick={onDelete} className="self-start text-danger hover:text-danger">
                Delete customer
              </Button>
            )}
          </aside>
        </div>
      </PageBody>
    </Page>
  );
}

function CustomerSkeleton({ back }: { back: ReactNode }) {
  return (
    <Page>
      <PageBody narrow className="pt-6 sm:pt-8">
        <div className="mb-5">{back}</div>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex flex-col gap-8">
            <div className="flex items-start gap-5">
              <Skeleton className="h-16 w-16 rounded-full" />
              <div className="flex flex-1 flex-col gap-3 pt-1">
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
            <Card>
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="flex h-[46px] items-center gap-3 border-b border-line px-4 last:border-b-0">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-3.5 flex-1" />
                </div>
              ))}
            </Card>
          </div>
          <Card padded className="flex flex-col gap-3">
            <Skeleton className="h-9 w-full" />
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-5 w-full" />
            ))}
          </Card>
        </div>
      </PageBody>
    </Page>
  );
}
