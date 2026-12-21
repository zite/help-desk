import { ArrowLeft, Buildings, Globe, Plus, Trash, UsersThree } from '@phosphor-icons/react';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { toast } from 'sonner';
import { useConfirm } from '../../lib/confirm';
import { plural, timeAgo } from '../../lib/format';
import { useScopedTickets } from '../../lib/queries';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { Card, EmptyState, FactRow, Page, PageBody, Section, Skeleton } from '../../ui/Layout';
import { AddCustomerDialog } from './dialogs';
import { CsatSummary, InlineNotes, InlineText, TicketList, TierBadge, TierPicker } from './parts';
import { useDeleteOrganization, useOrganization, useUpdateOrganization } from './queries';

export function OrganizationPage() {
  const { id = '' } = useParams({ strict: false });
  const navigate = useNavigate();
  const confirm = useConfirm();
  const { data, isLoading, error } = useOrganization(id);
  const tickets = useScopedTickets({ organizationId: id });
  const update = useUpdateOrganization(id);
  const remove = useDeleteOrganization();
  const [adding, setAdding] = useState(false);

  const back = (
    <Link to="/organizations" className="inline-flex items-center gap-1.5 text-meta text-ink-3 hover:text-ink">
      <ArrowLeft size={14} />
      Organizations
    </Link>
  );

  if (isLoading) return <OrganizationSkeleton back={back} />;
  if (!data || error) {
    return (
      <Page>
        <PageBody narrow>
          {back}
          <EmptyState
            icon={<Buildings size={22} weight="duotone" />}
            title="Organization not found"
            description="It may have been deleted, or the link is wrong."
            action={
              <Button variant="secondary" onClick={() => navigate({ to: '/organizations' })}>
                Back to organizations
              </Button>
            }
          />
        </PageBody>
      </Page>
    );
  }

  const o = data.organization;
  const people = data.people;

  const onDelete = async () => {
    const ok = await confirm({
      title: `Delete ${o.name}?`,
      description: 'The organization and its notes are removed. This can’t be undone.',
      confirmLabel: 'Delete organization',
      destructive: true,
    });
    if (!ok) return;
    remove.mutate(o.id, { onSuccess: () => toast.success(`${o.name} deleted`) });
    navigate({ to: '/organizations' });
  };

  return (
    <Page>
      <PageBody narrow className="pt-6 sm:pt-8">
        <div className="mb-5">{back}</div>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex min-w-0 flex-col gap-8">
            <header className="flex items-start gap-4 sm:gap-5">
              <Avatar name={o.name} size={64} className="rounded-lg" />
              <div className="min-w-0 flex-1">
                <h1 className="truncate font-display text-[28px] leading-9 text-ink sm:text-display">{o.name}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-ui text-ink-2">
                  <TierBadge tier={o.tier} />
                  {o.domain && (
                    <span className="inline-flex items-center gap-1.5">
                      <Globe size={16} className="text-ink-3" />
                      {o.domain}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <UsersThree size={16} className="text-ink-3" />
                    {plural(o.people, 'person', 'people')}
                  </span>
                  <span className="tabular">{o.openTickets} open of {plural(o.totalTickets, 'ticket')}</span>
                </div>
              </div>
            </header>

            <Section
              title="People"
              count={people.length || undefined}
              action={
                <Button variant="ghost" size="sm" leading={<Plus size={15} />} onClick={() => setAdding(true)}>
                  Add person
                </Button>
              }
            >
              {people.length === 0 ? (
                <Card>
                  <EmptyState
                    compact
                    icon={<UsersThree size={22} weight="duotone" />}
                    title="No people yet"
                    description="Add the customers who work here to see all their tickets in one place."
                    action={
                      <Button variant="secondary" leading={<Plus size={16} />} onClick={() => setAdding(true)}>
                        Add person
                      </Button>
                    }
                  />
                </Card>
              ) : (
                <Card className="overflow-hidden">
                  <ul>
                    {people.map(p => (
                      <li key={p.id} className="border-b border-line last:border-b-0">
                        <Link
                          to="/customers/$id"
                          params={{ id: p.id }}
                          disabled={p.id.startsWith('tmp-')}
                          className="flex min-h-[46px] items-center gap-3 px-4 py-2 text-ui transition-colors hover:bg-hover/60"
                        >
                          <Avatar name={p.name} size={28} />
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-medium text-ink">{p.name}</div>
                            <div className="truncate text-meta text-ink-3">{[p.title, p.email].filter(Boolean).join(' · ')}</div>
                          </div>
                          <span className={p.openTickets ? 'shrink-0 text-meta text-ink' : 'shrink-0 text-meta text-ink-3'}>{p.openTickets} open</span>
                          <span className="tabular hidden w-[72px] shrink-0 text-right text-meta text-ink-3 sm:inline">
                            {p.lastContactedAt ? timeAgo(p.lastContactedAt) : 'Never'}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </Section>

            <Section title="Tickets" count={tickets.data?.tickets.length || undefined} description={o.openTickets ? `${o.openTickets} open` : undefined}>
              <TicketList tickets={tickets.data?.tickets} loading={tickets.isLoading} showCustomer />
            </Section>

            {data.csat.good + data.csat.bad > 0 && (
              <Section title="Satisfaction">
                <CsatSummary good={data.csat.good} bad={data.csat.bad} />
              </Section>
            )}
          </div>

          <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
            <Card padded className="flex flex-col gap-1">
              <FactRow label="Name">
                <InlineText label="Name" value={o.name} required placeholder="Add name" onSave={v => update.mutate({ name: v })} />
              </FactRow>
              <FactRow label="Domain">
                <InlineText label="Domain" value={o.domain} placeholder="Add domain" onSave={v => update.mutate({ domain: v.toLowerCase() })} />
              </FactRow>
              <FactRow label="Tier">
                <TierPicker value={o.tier} onChange={tier => update.mutate({ tier })} />
              </FactRow>
              <div className="mt-3 flex flex-col gap-1.5">
                <div className="text-ui text-ink-3">Notes</div>
                <InlineNotes value={o.notes} onSave={v => update.mutate({ notes: v })} />
              </div>
            </Card>
            {o.people === 0 && people.length === 0 && (
              <Button variant="ghost" size="sm" leading={<Trash size={15} />} onClick={onDelete} className="self-start text-danger hover:text-danger">
                Delete organization
              </Button>
            )}
          </aside>
        </div>
      </PageBody>
      <AddCustomerDialog open={adding} onOpenChange={setAdding} organizationId={o.id} />
    </Page>
  );
}

function OrganizationSkeleton({ back }: { back: ReactNode }) {
  return (
    <Page>
      <PageBody narrow className="pt-6 sm:pt-8">
        <div className="mb-5">{back}</div>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex flex-col gap-8">
            <div className="flex items-start gap-5">
              <Skeleton className="h-16 w-16 rounded-lg" />
              <div className="flex flex-1 flex-col gap-3 pt-1">
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
            <Card>
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="flex h-[46px] items-center gap-3 border-b border-line px-4 last:border-b-0">
                  <Skeleton className="h-7 w-7 rounded-full" />
                  <Skeleton className="h-3.5 flex-1" />
                </div>
              ))}
            </Card>
          </div>
          <Card padded className="flex flex-col gap-3">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-5 w-full" />
            ))}
          </Card>
        </div>
      </PageBody>
    </Page>
  );
}
