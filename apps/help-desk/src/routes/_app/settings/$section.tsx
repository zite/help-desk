import { createFileRoute, redirect } from '@tanstack/react-router';
import { SettingsPage, SETTINGS_SECTION_IDS } from '../../../features/settings/SettingsPage';

export const Route = createFileRoute('/_app/settings/$section')({
  beforeLoad: ({ params }) => {
    if (!SETTINGS_SECTION_IDS.includes(params.section)) {
      throw redirect({ to: '/settings/$section', params: { section: 'general' }, replace: true });
    }
  },
  component: SettingsPage,
});
