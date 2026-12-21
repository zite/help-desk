import { Funnel, Lightning, SlidersHorizontal, Tag, Timer, UsersThree, IdentificationBadge } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Link, useParams } from '@tanstack/react-router';
import { cn } from '../../ui/cn';
import { Page, PageHeader } from '../../ui/Layout';
import { AgentsSection } from './AgentsSection';
import { GeneralSection } from './GeneralSection';
import { MacrosSection } from './MacrosSection';
import { SlaSection } from './SlaSection';
import { TagsSection } from './TagsSection';
import { TeamsSection } from './TeamsSection';
import { ViewsSection } from './ViewsSection';

const SECTIONS: { id: string; label: string; icon: ReactNode; render: () => ReactNode }[] = [
  { id: 'general', label: 'General', icon: <SlidersHorizontal size={17} />, render: () => <GeneralSection /> },
  { id: 'agents', label: 'Team members', icon: <IdentificationBadge size={17} />, render: () => <AgentsSection /> },
  { id: 'teams', label: 'Teams', icon: <UsersThree size={17} />, render: () => <TeamsSection /> },
  { id: 'tags', label: 'Tags', icon: <Tag size={17} />, render: () => <TagsSection /> },
  { id: 'macros', label: 'Macros', icon: <Lightning size={17} />, render: () => <MacrosSection /> },
  { id: 'sla', label: 'SLA policies', icon: <Timer size={17} />, render: () => <SlaSection /> },
  { id: 'views', label: 'Views', icon: <Funnel size={17} />, render: () => <ViewsSection /> },
];

export const SETTINGS_SECTION_IDS = SECTIONS.map(s => s.id);

export function SettingsPage() {
  const { section } = useParams({ strict: false });
  // The route's beforeLoad sends an unknown section on to General before this renders.
  const current = SECTIONS.find(s => s.id === section) ?? SECTIONS[0];

  return (
    <Page>
      <PageHeader eyebrow="Settings" title="Settings" description="How your desk works: the team, the tools they reply with and the targets they work to." />
      <div className="flex flex-col gap-6 px-5 py-6 sm:px-8 md:flex-row md:gap-10">
        <nav aria-label="Settings sections" className="-mx-1 flex shrink-0 gap-0.5 overflow-x-auto md:mx-0 md:w-[220px] md:flex-col md:overflow-visible">
          {SECTIONS.map(s => {
            const active = s.id === current.id;
            return (
              <Link
                key={s.id}
                to="/settings/$section"
                params={{ section: s.id }}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-9 shrink-0 items-center gap-2.5 rounded-md px-2.5 text-ui font-medium transition-colors',
                  active ? 'bg-selected text-accent' : 'text-ink-2 hover:bg-hover hover:text-ink',
                )}
              >
                <span className={cn('flex', active ? 'text-accent' : 'text-ink-3')}>{s.icon}</span>
                {s.label}
              </Link>
            );
          })}
        </nav>
        <div key={current.id} className="min-w-0 max-w-[820px] flex-1 animate-fade-in pb-16">
          {current.render()}
        </div>
      </div>
    </Page>
  );
}
