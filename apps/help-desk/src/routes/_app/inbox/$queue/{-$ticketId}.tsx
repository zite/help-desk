import { createFileRoute } from '@tanstack/react-router';
import { InboxPage } from '../../../../features/inbox/InboxPage';

export const Route = createFileRoute('/_app/inbox/$queue/{-$ticketId}')({ component: InboxPage });
