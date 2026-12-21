import { createFileRoute } from '@tanstack/react-router';
import { TicketPage } from '../../../features/inbox/TicketPage';

export const Route = createFileRoute('/_app/tickets/$ticketId')({ component: TicketPage });
