import { ArrowLeft, CaretDown, Check, DotsThree, FileX, Trash, WarningCircle } from '@phosphor-icons/react';
import { useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Link, useNavigate, useParams, useSearch } from '@tanstack/react-router';
import remarkGfm from 'remark-gfm';
import { useConfirm } from '../../lib/confirm';
import { percent, shortDate, timeAgo } from '../../lib/format';
import { useWorkspace } from '../../lib/workspace';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Chip';
import { cn } from '../../ui/cn';
import { Segmented, Textarea } from '../../ui/Form';
import { Card, EmptyState, FactRow, Page, Skeleton } from '../../ui/Layout';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '../../ui/Menu';
import { OptionPicker } from '../../ui/OptionPicker';
import { CategoryIcon } from './categoryIcons';
import { useArticle, useDeleteArticle, useKnowledgeBase, type KbArticle } from './queries';
import { useArticleAutosave, type ArticleDraft, type SaveState } from './useArticleAutosave';

const ModeSegmented = Segmented<'write' | 'preview'>;
const StringPicker = OptionPicker<string>;

/**
 * `/kb/new` becomes `/kb/<id>` once the first save lands. The editor must stay
 * mounted through that swap or the writer loses their cursor, so its key only
 * changes when the route points at a different article.
 */
export function ArticleEditorPage() {
  const { articleId = 'new' } = useParams({ strict: false });
  const defaultCategoryId = useSearch({ from: '/_app/kb/$articleId', select: s => s.category ?? null });
  const adopted = useRef<string | null>(null);
  const session = useRef({ route: articleId, key: 0 });
  if (session.current.route !== articleId) {
    session.current = articleId === adopted.current ? { ...session.current, route: articleId } : { route: articleId, key: session.current.key + 1 };
    if (articleId !== adopted.current) adopted.current = null;
  }

  const isNew = articleId === 'new';
  const isAdopted = adopted.current === articleId;
  const q = useArticle(isNew ? null : articleId);

  if (!isNew && !isAdopted && !q.data) {
    if (q.isError) {
      return (
        <Page>
          <EmptyState
            icon={<FileX size={22} weight="duotone" />}
            title="Article not found"
            description="It may have been deleted. Head back to the knowledge base to find another."
            action={
              <Button asChild>
                <Link to="/kb">Back to knowledge base</Link>
              </Button>
            }
          />
        </Page>
      );
    }
    return <EditorSkeleton />;
  }

  return (
    <ArticleEditor
      key={session.current.key}
      articleId={isNew ? null : articleId}
      initial={q.data?.article ?? null}
      defaultCategoryId={defaultCategoryId}
      onAdopt={id => {
        adopted.current = id;
      }}
    />
  );
}

function draftFrom(a: KbArticle | null, categoryId: string | null): ArticleDraft {
  return {
    title: a?.title ?? '',
    excerpt: a?.excerpt ?? '',
    body: a?.body ?? '',
    categoryId: a ? a.categoryId : categoryId,
    status: a?.status ?? 'Draft',
  };
}

function ArticleEditor({
  articleId,
  initial,
  defaultCategoryId,
  onAdopt,
}: {
  articleId: string | null;
  initial: KbArticle | null;
  defaultCategoryId: string | null;
  onAdopt: (id: string) => void;
}) {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const remove = useDeleteArticle();
  const kb = useKnowledgeBase();
  const [draft, setDraft] = useState<ArticleDraft>(() => draftFrom(initial, defaultCategoryId));
  const draftRef = useRef(draft);
  const [mode, setMode] = useState<'write' | 'preview'>('write');

  const autosave = useArticleAutosave(articleId, article => {
    onAdopt(article.id);
    navigate({ to: '/kb/$articleId', params: { articleId: article.id }, replace: true });
  });
  const savedId = autosave.idRef.current;
  const detail = useArticle(savedId);
  const article = detail.data?.article ?? initial;

  const change = (patch: Partial<ArticleDraft>, immediate = false) => {
    const next = { ...draftRef.current, ...patch };
    draftRef.current = next;
    setDraft(next);
    const meaningful = Boolean(next.title.trim() || next.excerpt.trim() || next.body.trim());
    if (!autosave.idRef.current && !meaningful) return;
    autosave.schedule(next);
    if (immediate) autosave.flush();
  };

  const published = draft.status === 'Published';
  const categories = kb.data?.categories ?? [];
  const category = categories.find(c => c.id === draft.categoryId) ?? null;
  const categoryOptions = useMemo(
    () => categories.map(c => ({ value: c.id, label: c.name, icon: <CategoryIcon name={c.icon} size={16} className="text-ink-2" /> })),
    [categories],
  );

  const onDelete = async () => {
    const id = autosave.idRef.current;
    const ok = await confirm({
      title: 'Delete this article?',
      description: published ? 'It disappears from the Help Center straight away. This can’t be undone.' : 'This can’t be undone.',
      confirmLabel: 'Delete article',
      destructive: true,
    });
    if (!ok) return;
    autosave.cancel();
    navigate({ to: '/kb' });
    if (id) remove.mutate(id);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      autosave.flush();
    }
  };

  return (
    <Page className="bg-card">
      <div onKeyDown={onKeyDown} className="min-h-full">
        <div className="sticky top-0 z-10 flex h-[52px] items-center gap-2 border-b border-line bg-card px-3 sm:px-6">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/kb">
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">Knowledge base</span>
            </Link>
          </Button>
          <Badge tone={published ? 'success' : 'note'}>{draft.status}</Badge>
          <SaveIndicator state={autosave.idRef.current || autosave.state !== 'saved' ? autosave.state : null} />
          <div className="ml-auto flex items-center gap-2">
            <ModeSegmented
              value={mode}
              onChange={setMode}
              options={[
                { value: 'write', label: 'Write' },
                { value: 'preview', label: 'Preview' },
              ]}
            />
            {published ? (
              <Button variant="ghost" size="sm" onClick={() => change({ status: 'Draft' }, true)}>
                Unpublish
              </Button>
            ) : (
              <Button variant="primary" size="sm" disabled={!draft.title.trim()} onClick={() => change({ status: 'Published' }, true)}>
                Publish
              </Button>
            )}
            <Menu>
              <MenuTrigger asChild>
                <Button variant="ghost" size="sm" icon aria-label="More actions">
                  <DotsThree size={18} weight="bold" />
                </Button>
              </MenuTrigger>
              <MenuContent align="end">
                <MenuItem icon={<Trash size={16} />} destructive onSelect={() => void onDelete()}>
                  Delete article
                </MenuItem>
              </MenuContent>
            </Menu>
          </div>
        </div>

        <div className="flex justify-center gap-10 px-5 pb-24 pt-10 sm:px-8">
          <article className="w-full min-w-0 max-w-[760px]">
            {mode === 'write' ? (
              <>
                <input
                  value={draft.title}
                  onChange={e => change({ title: e.target.value })}
                  placeholder="Article title"
                  aria-label="Title"
                  autoFocus={!articleId}
                  maxLength={200}
                  className="w-full bg-transparent font-display text-[28px] leading-9 text-ink outline-none placeholder:text-ink-3 sm:text-display"
                />
                <input
                  value={draft.excerpt}
                  onChange={e => change({ excerpt: e.target.value })}
                  placeholder="A one-line summary, shown in search results and article lists"
                  aria-label="Summary"
                  maxLength={400}
                  className="mt-2 w-full bg-transparent text-body text-ink-2 outline-none placeholder:text-ink-3"
                />
                <div className="mt-4 flex items-center gap-2 border-b border-line pb-4">
                  <StringPicker
                    options={categoryOptions}
                    value={draft.categoryId}
                    onChange={id => change({ categoryId: id })}
                    placeholder="Find a category…"
                    emptyText="No categories yet"
                    trigger={
                      <button type="button" className="-ml-2 inline-flex h-8 items-center gap-1.5 rounded-sm px-2 text-ui hover:bg-hover">
                        {category ? (
                          <>
                            <CategoryIcon name={category.icon} size={16} className="text-ink-2" />
                            <span className="text-ink">{category.name}</span>
                          </>
                        ) : (
                          <span className="text-ink-3">Choose a category</span>
                        )}
                        <CaretDown size={12} className="text-ink-3" />
                      </button>
                    }
                  />
                </div>
                <Textarea
                  bare
                  value={draft.body}
                  onChange={e => change({ body: e.target.value })}
                  minRows={14}
                  maxHeight={100_000}
                  aria-label="Article body"
                  placeholder="Write the answer. Markdown works: headings, lists, links and tips."
                  className="mt-5 leading-[1.65] text-ink"
                />
                <p className="mt-4 border-t border-line pt-3 text-meta text-ink-3">
                  <span className="font-medium text-ink-2">Markdown</span> · ## Heading · **bold** · 1. Steps · - List · &gt; Tip · [link](https://…)
                </p>
              </>
            ) : (
              <ArticlePreview draft={draft} categoryName={category?.name ?? null} />
            )}
          </article>

          <aside className="hidden w-[280px] shrink-0 xl:block">
            <div className="sticky top-[76px]">
              <StatsCard article={article} draft={draft} />
            </div>
          </aside>
        </div>
      </div>
    </Page>
  );
}

function SaveIndicator({ state }: { state: SaveState | null }) {
  if (!state) return null;
  if (state === 'error') {
    return (
      <span className="inline-flex items-center gap-1 text-meta text-danger">
        <WarningCircle size={14} /> Not saved
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-meta text-ink-3" aria-live="polite">
      {state === 'saving' ? (
        'Saving…'
      ) : (
        <>
          <Check size={13} /> Saved
        </>
      )}
    </span>
  );
}

function ArticlePreview({ draft, categoryName }: { draft: ArticleDraft; categoryName: string | null }) {
  return (
    <div className="animate-fade-in">
      {categoryName && <div className="mb-2 text-meta text-ink-3">{categoryName}</div>}
      <h1 className={cn('font-display text-[28px] leading-9 sm:text-display', draft.title ? 'text-ink' : 'text-ink-3')}>{draft.title || 'Untitled article'}</h1>
      {draft.excerpt && <p className="mt-2 text-body text-ink-2">{draft.excerpt}</p>}
      <div className="mt-6 border-t border-line pt-6">
        {draft.body.trim() ? (
          <div className="prose-desk">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{draft.body}</ReactMarkdown>
          </div>
        ) : (
          <p className="text-body text-ink-3">Nothing to preview yet.</p>
        )}
      </div>
    </div>
  );
}

function StatsCard({ article, draft }: { article: KbArticle | null; draft: ArticleDraft }) {
  const { agentById, me } = useWorkspace();
  const authorId = article?.authorId ?? me.id;
  const author = agentById.get(authorId)?.name ?? (authorId === me.id ? me.name : 'Unknown');
  const yes = article?.helpfulYes ?? 0;
  const no = article?.helpfulNo ?? 0;
  const publishedAt = article?.publishedAt ?? (draft.status === 'Published' ? new Date().toISOString() : null);
  return (
    <Card padded>
      <div className="text-micro font-semibold uppercase text-ink-3">Views</div>
      <div className="mt-1 font-display text-display tabular text-ink">{(article?.views ?? 0).toLocaleString()}</div>
      <div className="mt-4 text-micro font-semibold uppercase text-ink-3">Helpful</div>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="font-display text-display-sm tabular text-ink">{percent(yes, yes + no)}</span>
        <span className="text-meta tabular text-ink-3">
          {yes} yes · {no} no
        </span>
      </div>
      <div className="mt-5 border-t border-line pt-3">
        <FactRow label="Published">
          <span className={cn('text-ui', publishedAt ? 'text-ink' : 'text-ink-3')}>{publishedAt ? shortDate(publishedAt) : 'Not yet'}</span>
        </FactRow>
        <FactRow label="Author">
          <span className="truncate text-ui text-ink">{author}</span>
        </FactRow>
        <FactRow label="Updated">
          <span className="text-ui text-ink">{article?.updatedAt ? timeAgo(article.updatedAt) : '—'}</span>
        </FactRow>
        {article?.slug && (
          <FactRow label="URL slug">
            <span className="truncate text-meta text-ink-2" title={article.slug}>
              {article.slug}
            </span>
          </FactRow>
        )}
      </div>
    </Card>
  );
}

function EditorSkeleton() {
  return (
    <Page className="bg-card">
      <div className="flex h-[52px] items-center gap-3 border-b border-line px-6">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <div className="mx-auto flex max-w-[760px] flex-col gap-4 px-5 pt-10 sm:px-8">
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="mt-6 h-4 w-full" />
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    </Page>
  );
}
