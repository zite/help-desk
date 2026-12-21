import { useState } from 'react';
import { useNavigate, useParams } from '@tanstack/react-router';
import { inboxLink } from '../../lib/links';
import { CustomerPanel } from './CustomerPanel';
import { TicketView } from './TicketView';

/** A ticket on its own page, for links shared outside the inbox. */
export function TicketPage() {
  const { ticketId = '' } = useParams({ strict: false });
  const navigate = useNavigate();
  const [panelOpen, setPanelOpen] = useState(true);
  return (
    <div className="flex h-full min-h-0">
      <section className="mx-auto flex h-full w-full max-w-[1000px] min-w-0 flex-1 flex-col border-x border-line">
        <TicketView ticketId={ticketId} onBack={() => navigate(inboxLink('mine'))} panelOpen={panelOpen} onTogglePanel={() => setPanelOpen(v => !v)} />
      </section>
      {panelOpen && (
        <aside className="hidden w-[320px] shrink-0 overflow-y-auto border-l border-line bg-paper xl:block">
          <CustomerPanel ticketId={ticketId} />
        </aside>
      )}
    </div>
  );
}
