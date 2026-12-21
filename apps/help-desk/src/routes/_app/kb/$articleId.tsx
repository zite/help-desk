import { createFileRoute } from '@tanstack/react-router';
import { ArticleEditorPage } from '../../../features/kb/ArticleEditorPage';
import { categorySearch } from '../../../lib/links';

export const Route = createFileRoute('/_app/kb/$articleId')({ validateSearch: categorySearch, component: ArticleEditorPage });
