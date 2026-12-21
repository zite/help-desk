import { createFileRoute } from '@tanstack/react-router';
import { MyRequestsPage } from '../../../pages/MyRequestsPage';

export const Route = createFileRoute('/_app/requests/')({ component: MyRequestsPage });
