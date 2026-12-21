import { createFileRoute } from '@tanstack/react-router';
import { OrganizationPage } from '../../../features/customers/OrganizationPage';

export const Route = createFileRoute('/_app/organizations/$id')({ component: OrganizationPage });
