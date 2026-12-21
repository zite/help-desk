import { createFileRoute } from '@tanstack/react-router';
import { OrganizationsPage } from '../../../features/customers/OrganizationsPage';

export const Route = createFileRoute('/_app/organizations/')({ component: OrganizationsPage });
