import { createFileRoute } from '@tanstack/react-router';
import { KnowledgeBasePage } from '../../../features/kb/KnowledgeBasePage';
import { categorySearch } from '../../../lib/links';

export const Route = createFileRoute('/_app/kb/')({ validateSearch: categorySearch, component: KnowledgeBasePage });
