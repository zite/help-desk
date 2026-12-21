import { Dialog, DialogBody, DialogContent, DialogHeader } from '../ui/Dialog';
import { Kbd } from '../ui/Kbd';

const GROUPS: { title: string; items: [string, string][] }[] = [
  {
    title: 'Anywhere',
    items: [
      ['mod+k', 'Search and commands'],
      ['C', 'New ticket'],
      ['?', 'Keyboard shortcuts'],
      ['G I', 'Go to inbox'],
      ['G C', 'Go to customers'],
      ['G K', 'Go to knowledge base'],
      ['G R', 'Go to reports'],
      ['G S', 'Go to settings'],
    ],
  },
  {
    title: 'Inbox',
    items: [
      ['J', 'Next ticket'],
      ['K', 'Previous ticket'],
      ['/', 'Search this queue'],
      ['X', 'Select ticket'],
      [']', 'Show or hide customer panel'],
    ],
  },
  {
    title: 'Ticket',
    items: [
      ['R', 'Reply'],
      ['N', 'Internal note'],
      ['M', 'Insert a macro'],
      ['E', 'Solve'],
      ['S', 'Set status'],
      ['P', 'Set priority'],
      ['A', 'Assign'],
      ['I', 'Assign to me'],
      ['L', 'Tags'],
      ['H', 'Snooze'],
      ['mod+enter', 'Send'],
      ['mod+shift+enter', 'Send and solve'],
      ['esc', 'Leave the composer'],
    ],
  },
];

export function ShortcutsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader title="Keyboard shortcuts" description="Every action in the desk is one key away." />
        <DialogBody className="grid gap-6 pb-6 sm:grid-cols-3">
          {GROUPS.map(g => (
            <section key={g.title}>
              <h3 className="mb-2 text-micro font-semibold uppercase text-ink-3">{g.title}</h3>
              <ul className="flex flex-col">
                {g.items.map(([keys, label]) => (
                  <li key={label} className="flex h-9 items-center justify-between gap-3 border-b border-line text-ui last:border-b-0">
                    <span className="text-ink">{label}</span>
                    <Kbd keys={keys} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
