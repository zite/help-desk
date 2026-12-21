import { createFileRoute, redirect } from '@tanstack/react-router';
import { inboxLink } from '../../../lib/links';

export const Route = createFileRoute('/_app/inbox/')({
  beforeLoad: () => {
    throw redirect({ ...inboxLink('mine'), replace: true });
  },
});
