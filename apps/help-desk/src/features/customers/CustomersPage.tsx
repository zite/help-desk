import { Plus, UsersThree } from '@phosphor-icons/react';
import { useDeferredValue, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { plural, timeAgo } from '../../lib/format';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { cn } from '../../ui/cn';
import { SearchField } from '../../ui/Form';
import { Card, EmptyState, Page, PageBody, PageHeader, Table, TableHead, Td, Th, Tr } from '../../ui/Layout';
import { AddCustomerDialog } from './dialogs';
import { DirectorySwitch, TableSkeleton } from './parts';
import { useCustomers, type CustomerRow } from './queries';

export function CustomersPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const query = useDeferredValue(search.trim());
  const [adding, setAdding] = useState(false);
  const { data, isLoading } = useCustomers(query);
  const customers = data?.customers ?? [];

  const open = (c: CustomerRow) => {
    if (!c.id.startsWith('tmp-')) navigate({ to: '/customers/$id', params: { id: c.id } });
  };

  return (
    <Page>
      <PageHeader
        eyebrow="Customers"
        title="Customers"
        description="Everyone who has written in, with their organization and how their conversations are going."
        actions={
          <Button variant="primary" leading={<Plus size={16} />} onClick={() => setAdding(true)}>
            Add customer
          </Button>
        }
      />
      <PageBody>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <DirectorySwitch current="customers" />
          <SearchField value={search} onChange={setSearch} placeholder="Search name, email, organization" className="w-full sm:ml-auto sm:w-[300px]" />
        </div>

        {isLoading && !data ? (
          <TableSkeleton columns={6} />
        ) : customers.length === 0 ? (
          <Card>
            {query ? (
              <EmptyState
                compact
                icon={<UsersThree size={22} weight="duotone" />}
                title="No one matches"
                description={`Nobody’s name, email or organization contains “${query}”.`}
                action={
                  <Button variant="secondary" onClick={() => setSearch('')}>
                    Clear search
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<UsersThree size={22} weight="duotone" />}
                title="No customers yet"
                description="People appear here when they open a ticket. You can also add someone yourself."
                action={
                  <Button variant="primary" leading={<Plus size={16} />} onClick={() => setAdding(true)}>
                    Add customer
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
                <Th>Organization</Th>
                <Th align="right">Open tickets</Th>
                <Th align="right">Total tickets</Th>
                <Th>Last contacted</Th>
                <Th className="hidden lg:table-cell">Location</Th>
              </TableHead>
              <tbody>
                {customers.map(c => (
                  <Tr key={c.id} onClick={() => open(c)} className={cn(c.id.startsWith('tmp-') && 'cursor-default')}>
                    <Td className="max-w-[320px]">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar name={c.name} size={28} />
                        <div className="min-w-0">
                          <div className="truncate font-medium text-ink">{c.name}</div>
                          <div className="truncate text-meta text-ink-3">{c.email}</div>
                        </div>
                      </div>
                    </Td>
                    <Td className="max-w-[220px] truncate text-ink-2">{c.organizationName ?? <span className="text-ink-3">—</span>}</Td>
                    <Td align="right" className={c.openTickets ? 'font-medium text-ink' : 'text-ink-3'}>
                      {c.openTickets}
                    </Td>
                    <Td align="right" className="text-ink-2">
                      {c.totalTickets}
                    </Td>
                    <Td className="whitespace-nowrap text-ink-2">{c.lastContactedAt ? timeAgo(c.lastContactedAt) : <span className="text-ink-3">Never</span>}</Td>
                    <Td className="hidden max-w-[200px] truncate text-ink-2 lg:table-cell">{c.location || <span className="text-ink-3">—</span>}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>

            <Card className="overflow-hidden md:hidden">
              <ul>
                {customers.map(c => (
                  <li key={c.id} className="border-b border-line last:border-b-0">
                    <button type="button" onClick={() => open(c)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-hover/60">
                      <Avatar name={c.name} size={32} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-ui font-medium text-ink">{c.name}</div>
                        <div className="truncate text-meta text-ink-3">{[c.organizationName, c.email].filter(Boolean).join(' · ')}</div>
                      </div>
                      <div className="shrink-0 text-right text-meta">
                        <div className={c.openTickets ? 'text-ink' : 'text-ink-3'}>{c.openTickets} open</div>
                        <div className="text-ink-3">{c.lastContactedAt ? timeAgo(c.lastContactedAt) : 'Never'}</div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
            <p className="mt-3 text-meta text-ink-3">{plural(customers.length, 'customer')}</p>
          </>
        )}
      </PageBody>
      <AddCustomerDialog open={adding} onOpenChange={setAdding} />
    </Page>
  );
}
