import { useState, type FormEvent } from 'react';
import { TIERS, type Tier } from '../../lib/constants';
import { Button } from '../../ui/Button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from '../../ui/Dialog';
import { Field, Input, Select, Textarea } from '../../ui/Form';
import { OrganizationPicker } from './parts';
import { tmpId, useCreateCustomer, useCreateOrganization } from './queries';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AddCustomerDialog({ open, onOpenChange, organizationId }: { open: boolean; onOpenChange: (o: boolean) => void; organizationId?: string }) {
  const create = useCreateCustomer();
  const empty = { name: '', email: '', title: '', phone: '', location: '' };
  const [form, setForm] = useState(empty);
  const [orgId, setOrgId] = useState<string | null>(organizationId ?? null);
  const [tried, setTried] = useState(false);
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [k]: e.target.value }));

  const nameError = tried && !form.name.trim() ? 'Add a name' : undefined;
  const emailError = tried && !EMAIL.test(form.email.trim()) ? 'Add a valid email' : undefined;

  const close = (o: boolean) => {
    onOpenChange(o);
    if (!o) {
      setForm(empty);
      setOrgId(organizationId ?? null);
      setTried(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!form.name.trim() || !EMAIL.test(form.email.trim())) return;
    create.mutate({
      tmpId: tmpId(),
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      organizationId: orgId,
      title: form.title.trim(),
      phone: form.phone.trim(),
      location: form.location.trim(),
    });
    close(false);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent size="md">
        <form onSubmit={submit} className="flex min-h-0 flex-col">
          <DialogHeader title="Add customer" description="Someone you support. Tickets from their email land on their profile." />
          <DialogBody className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" error={nameError} htmlFor="cust-name">
              <Input id="cust-name" value={form.name} onChange={set('name')} invalid={!!nameError} placeholder="Maya Chen" />
            </Field>
            <Field label="Email" error={emailError} htmlFor="cust-email">
              <Input id="cust-email" type="email" value={form.email} onChange={set('email')} invalid={!!emailError} placeholder="maya@company.com" />
            </Field>
            <Field label="Organization" className="sm:col-span-2">
              <OrganizationPicker value={orgId} onChange={setOrgId} variant="field" />
            </Field>
            <Field label="Title" htmlFor="cust-title">
              <Input id="cust-title" value={form.title} onChange={set('title')} placeholder="Head of operations" />
            </Field>
            <Field label="Phone" htmlFor="cust-phone">
              <Input id="cust-phone" type="tel" value={form.phone} onChange={set('phone')} placeholder="+1 555 0100" />
            </Field>
            <Field label="Location" htmlFor="cust-location" className="sm:col-span-2">
              <Input id="cust-location" value={form.location} onChange={set('location')} placeholder="Lisbon, Portugal" />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add customer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AddOrganizationDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const create = useCreateOrganization();
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [tier, setTier] = useState<Tier>('Standard');
  const [notes, setNotes] = useState('');
  const [tried, setTried] = useState(false);
  const nameError = tried && !name.trim() ? 'Add a name' : undefined;

  const close = (o: boolean) => {
    onOpenChange(o);
    if (!o) {
      setName('');
      setDomain('');
      setTier('Standard');
      setNotes('');
      setTried(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!name.trim()) return;
    create.mutate({ tmpId: tmpId(), name: name.trim(), domain: domain.trim().toLowerCase(), tier, notes });
    close(false);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent size="sm">
        <form onSubmit={submit} className="flex min-h-0 flex-col">
          <DialogHeader title="Add organization" description="A company your customers belong to." />
          <DialogBody className="flex flex-col gap-4">
            <Field label="Name" error={nameError} htmlFor="org-name">
              <Input id="org-name" value={name} onChange={e => setName(e.target.value)} invalid={!!nameError} placeholder="Northwind" />
            </Field>
            <Field label="Domain" hint="Used to recognise people from this company" htmlFor="org-domain">
              <Input id="org-domain" value={domain} onChange={e => setDomain(e.target.value)} placeholder="northwind.com" />
            </Field>
            <Field label="Tier" htmlFor="org-tier">
              <Select id="org-tier" value={tier} onChange={e => setTier(e.target.value as Tier)}>
                {TIERS.map(t => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Notes" htmlFor="org-notes">
              <Textarea id="org-notes" value={notes} onChange={e => setNotes(e.target.value)} minRows={3} placeholder="Contract details, key contacts, anything the team should know" />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add organization
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
