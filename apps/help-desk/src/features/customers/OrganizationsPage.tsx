import { Buildings, Plus } from '@phosphor-icons/react';
import { useDeferredValue, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { plural } from '../../lib/format';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { cn } from '../../ui/cn';
import { SearchField } from '../../ui/Form';
import { Card, EmptyState, Page, PageBody, PageHeader, Table, TableHead, Td, Th, Tr } from '../../ui/Layout';
import { AddOrganizationDialog } from './dialogs';
import { DirectorySwitch, TableSkeleton, TierBadge } from './parts';
import { useOrganizations, type OrganizationRow } from './queries';

export function OrganizationsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const query = useDeferredValue(search.trim());
  const [adding, setAdding] = useState(false);
  const { data, isLoading } = useOrganizations(query);
  const orgs = data?.organizations ?? [];

  const open = (o: OrganizationRow) => {
    if (!o.id.startsWith('tmp-')) navigate({ to: '/organizations/$id', params: { id: o.id } });
  };

  return (
    <Page>
      <PageHeader
        eyebrow="Customers"
        title="Organizations"
        description="The companies your customers belong to, their tier and how much they lean on support."
        actions={
          <Button variant="primary" leading={<Plus size={16} />} onClick={() => setAdding(true)}>
            Add organization
          </Button>
        }
      />
      <PageBody>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <DirectorySwitch current="organizations" />
          <SearchField value={search} onChange={setSearch} placeholder="Search name or domain" className="w-full sm:ml-auto sm:w-[300px]" />
        </div>

        {isLoading && !data ? (
          <TableSkeleton columns={6} rows={6} />
        ) : orgs.length === 0 ? (
          <Card>
            {query ? (
              <EmptyState
                compact
                icon={<Buildings size={22} weight="duotone" />}
                title="No organizations match"
                description={`No name or domain contains “${query}”.`}
                action={
                  <Button variant="secondary" onClick={() => setSearch('')}>
                    Clear search
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<Buildings size={22} weight="duotone" />}
                title="No organizations yet"
                description="Group customers by company to see their tier and every ticket they’ve opened."
                action={
                  <Button variant="primary" leading={<Plus size={16} />} onClick={() => setAdding(true)}>
                    Add organization
                  </Button>
                }
              />
            )}
          </Card>
        ) : (
          <>
            <Table className="hidden md:block">
              <TableHead>
                <Th>Name</Th>
                <Th>Domain</Th>
                <Th>Tier</Th>
                <Th align="right">People</Th>
                <Th align="right">Open tickets</Th>
                <Th align="right">Total tickets</Th>
              </TableHead>
              <tbody>
                {orgs.map(o => (
                  <Tr key={o.id} onClick={() => open(o)} className={cn(o.id.startsWith('tmp-') && 'cursor-default')}>
                    <Td className="max-w-[320px]">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar name={o.name} size={28} className="rounded-sm" />
                        <span className="truncate font-medium text-ink">{o.name}</span>
                      </div>
                    </Td>
                    <Td className="max-w-[220px] truncate text-ink-2">{o.domain || <span className="text-ink-3">—</span>}</Td>
                    <Td>
                      <TierBadge tier={o.tier} />
                    </Td>
                    <Td align="right" className="text-ink-2">
                      {o.people}
                    </Td>
                    <Td align="right" className={o.openTickets ? 'font-medium text-ink' : 'text-ink-3'}>
                      {o.openTickets}
                    </Td>
                    <Td align="right" className="text-ink-2">
                      {o.totalTickets}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>

            <Card className="overflow-hidden md:hidden">
              <ul>
                {orgs.map(o => (
                  <li key={o.id} className="border-b border-line last:border-b-0">
                    <button type="button" onClick={() => open(o)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-hover/60">
                      <Avatar name={o.name} size={32} className="rounded-sm" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-ui font-medium text-ink">{o.name}</div>
                        <div className="truncate text-meta text-ink-3">
                          {[o.domain, plural(o.people, 'person', 'people')].filter(Boolean).join(' · ')}
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1 text-meta">
                        <TierBadge tier={o.tier} />
                        <span className={o.openTickets ? 'text-ink' : 'text-ink-3'}>{o.openTickets} open</span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
            <p className="mt-3 text-meta text-ink-3">{plural(orgs.length, 'organization')}</p>
          </>
        )}
      </PageBody>
      <AddOrganizationDialog open={adding} onOpenChange={setAdding} />
    </Page>
  );
}
