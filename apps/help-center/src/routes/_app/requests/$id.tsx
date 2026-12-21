import { createFileRoute } from '@tanstack/react-router';
import { RequestPage } from '../../../pages/RequestPage';

export const Route = createFileRoute('/_app/requests/$id')({ component: RequestPage });
