import { createFileRoute } from '@tanstack/react-router';
import { NewRequestPage } from '../../../pages/NewRequestPage';

export const Route = createFileRoute('/_app/requests/new')({ component: NewRequestPage });
