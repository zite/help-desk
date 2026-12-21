import { ArrowDown, ArrowUp, BookOpenText, DotsThree, FolderSimplePlus, MagnifyingGlass, PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { toast } from 'sonner';
import { useConfirm } from '../../lib/confirm';
import { percent, timeAgo } from '../../lib/format';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Chip';
import { cn } from '../../ui/cn';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from '../../ui/Dialog';
import { Field, Input, SearchField, Segmented } from '../../ui/Form';
import { Card, EmptyState, Page, PageBody, PageHeader, Skeleton } from '../../ui/Layout';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '../../ui/Menu';
import { CATEGORY_ICON_NAMES, CategoryIcon } from './categoryIcons';
import {
  newTempId,
  useDeleteCategory,
  useKnowledgeBase,
  useReorderCategories,
  useSaveCategory,
  type KbArticleSummary,
  type KbCategory,
} from './queries';

const StatusSegmented = Segmented<'all' | 'published' | 'drafts'>;

type StatusFilter = 'all' | 'published' | 'drafts';

const ROW_GRID = 'lg:grid lg:grid-cols-[minmax(0,1fr)_150px_96px_72px_76px_80px] lg:items-center lg:gap-4';

export function KnowledgeBasePage() {
  const navigate = useNavigate();
  const selected = useSearch({ from: '/_app/kb/', select: s => s.category ?? 'all' });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [dialog, setDialog] = useState<{ category: KbCategory | null } | null>(null);
  const kb = useKnowledgeBase();
  const saveCategory = useSaveCategory();

  const categories = kb.data?.categories ?? [];
  const articles = kb.data?.articles ?? [];
  const categoryById = useMemo(() => new Map(categories.map(c => [c.id, c])), [categories]);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of articles) if (a.categoryId) m.set(a.categoryId, (m.get(a.categoryId) ?? 0) + 1);
    return m;
  }, [articles]);
  const current = selected === 'all' ? null : categoryById.get(selected) ?? null;

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter(a => {
      if (current && a.categoryId !== current.id) return false;
      if (status === 'published' && a.status !== 'Published') return false;
      if (status === 'drafts' && a.status !== 'Draft') return false;
      if (q && !a.title.toLowerCase().includes(q) && !a.excerpt.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [articles, current, status, search]);

  const select = (id: string) => {
    navigate({ to: '/kb', search: id === 'all' ? {} : { category: id }, replace: true });
  };

  const newArticle = () => navigate({ to: '/kb/$articleId', params: { articleId: 'new' }, search: current ? { category: current.id } : {} });
  const filtered = Boolean(search.trim()) || status !== 'all';

  return (
    <Page>
      <PageHeader
        eyebrow="Knowledge base"
        title={current?.name ?? 'Knowledge base'}
        description="Articles your customers see in the Help Center"
        actions={
          <Button variant="primary" leading={<Plus size={16} />} onClick={newArticle}>
            New article
          </Button>
        }
      />
      <PageBody>
        <div className="flex flex-col gap-6 md:flex-row md:items-start">
          <CategoryNav
            loading={kb.isLoading}
            categories={categories}
            counts={counts}
            total={articles.length}
            selected={current ? current.id : 'all'}
            onSelect={select}
            onNew={() => setDialog({ category: null })}
            onEdit={c => setDialog({ category: c })}
          />

          <div className="min-w-0 flex-1">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <SearchField value={search} onChange={setSearch} placeholder="Search articles" className="min-w-[200px] flex-1 sm:max-w-[320px]" />
              <StatusSegmented
                value={status}
                onChange={setStatus}
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'published', label: 'Published' },
                  { value: 'drafts', label: 'Drafts' },
                ]}
              />
              <span className="ml-auto hidden text-meta tabular text-ink-3 sm:inline">
                {kb.data ? `${visible.length} of ${current ? counts.get(current.id) ?? 0 : articles.length}` : ''}
              </span>
            </div>

            <Card className="overflow-hidden">
              <div className={cn('hidden h-9 bg-sunken px-5 text-micro font-semibold uppercase text-ink-3 lg:grid', ROW_GRID, 'border-b border-line')}>
                <span>Article</span>
                <span>Category</span>
                <span>Status</span>
                <span className="text-right">Views</span>
                <span className="text-right">Helpful</span>
                <span className="text-right">Updated</span>
              </div>
              {kb.isLoading ? (
                <ArticleListSkeleton />
              ) : kb.isError ? (
                <EmptyState
                  compact
                  icon={<BookOpenText size={22} weight="duotone" />}
                  title="Couldn’t load the knowledge base"
                  description="Check your connection and try again."
                  action={<Button onClick={() => kb.refetch()}>Try again</Button>}
                />
              ) : articles.length === 0 ? (
                <EmptyState
                  icon={<BookOpenText size={22} weight="duotone" />}
                  title="Write your first article"
                  description="Answer the questions customers ask most, once. Published articles appear in the Help Center."
                  action={
                    <Button variant="primary" leading={<Plus size={16} />} onClick={newArticle}>
                      New article
                    </Button>
                  }
                />
              ) : visible.length === 0 ? (
                filtered ? (
                  <EmptyState
                    compact
                    icon={<MagnifyingGlass size={22} weight="duotone" />}
                    title="No articles match"
                    description="Try another search or status."
                    action={
                      <Button
                        onClick={() => {
                          setSearch('');
                          setStatus('all');
                        }}
                      >
                        Clear filters
                      </Button>
                    }
                  />
                ) : (
                  <EmptyState
                    compact
                    icon={<CategoryIcon name={current?.icon} size={22} />}
                    title={`Nothing in ${current?.name ?? 'this category'} yet`}
                    description="Group related answers here so customers can browse them in the Help Center."
                    action={
                      <Button variant="primary" leading={<Plus size={16} />} onClick={newArticle}>
                        New article
                      </Button>
                    }
                  />
                )
              ) : (
                <ul>
                  {visible.map(a => (
                    <ArticleRow key={a.id} article={a} category={a.categoryId ? categoryById.get(a.categoryId) : undefined} />
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      </PageBody>

      <CategoryDialog
        open={dialog !== null}
        category={dialog?.category ?? null}
        onClose={() => setDialog(null)}
        onSubmit={values => {
          const isNew = !values.id;
          saveCategory.mutate(
            { ...values, tempId: isNew ? newTempId() : undefined },
            { onSuccess: ({ category }) => isNew && select(category.id) },
          );
        }}
      />
    </Page>
  );
}

/* -------------------------------------------------------------- category nav */

function CategoryNav({
  loading,
  categories,
  counts,
  total,
  selected,
  onSelect,
  onNew,
  onEdit,
}: {
  loading: boolean;
  categories: KbCategory[];
  counts: Map<string, number>;
  total: number;
  selected: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  onEdit: (c: KbCategory) => void;
}) {
  const confirm = useConfirm();
  const remove = useDeleteCategory();
  const reorder = useReorderCategories();

  const move = (index: number, by: -1 | 1) => {
    const ids = categories.map(c => c.id);
    const target = index + by;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    reorder.mutate(ids);
  };

  const askDelete = async (c: KbCategory) => {
    const n = counts.get(c.id) ?? 0;
    if (n > 0) {
      toast.error(`${c.name} still has ${n} article${n === 1 ? '' : 's'}. Move or delete them first.`);
      return;
    }
    const ok = await confirm({
      title: `Delete ${c.name}?`,
      description: 'The category disappears from the Help Center. It has no articles, so nothing else changes.',
      confirmLabel: 'Delete category',
      destructive: true,
    });
    if (ok) {
      if (selected === c.id) onSelect('all');
      remove.mutate(c.id);
    }
  };

  return (
    <nav aria-label="Categories" className="flex shrink-0 flex-col gap-0.5 md:sticky md:top-6 md:w-[240px]">
      <div className="mb-1 px-2.5 text-micro font-semibold uppercase text-ink-3">Categories</div>
      <NavItem active={selected === 'all'} onClick={() => onSelect('all')} icon={<BookOpenText size={17} />} label="All articles" count={total} />
      {loading
        ? Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="mx-2.5 my-2 h-5" style={{ width: `${55 + ((i * 17) % 35)}%` }} />)
        : categories.map((c, i) => (
            <NavItem
              key={c.id}
              active={selected === c.id}
              onClick={() => onSelect(c.id)}
              icon={<CategoryIcon name={c.icon} />}
              label={c.name}
              count={counts.get(c.id) ?? 0}
              menu={
                <Menu>
                  <MenuTrigger asChild>
                    <button
                      type="button"
                      aria-label={`${c.name} options`}
                      disabled={c.id.startsWith('tmp-')}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm text-ink-3 transition-opacity hover:bg-pressed hover:text-ink focus-visible:opacity-100 data-[state=open]:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                    >
                      <DotsThree size={18} weight="bold" />
                    </button>
                  </MenuTrigger>
                  <MenuContent align="end">
                    <MenuItem icon={<PencilSimple size={16} />} onSelect={() => onEdit(c)}>
                      Rename
                    </MenuItem>
                    <MenuItem icon={<ArrowUp size={16} />} disabled={i === 0} onSelect={() => move(i, -1)}>
                      Move up
                    </MenuItem>
                    <MenuItem icon={<ArrowDown size={16} />} disabled={i === categories.length - 1} onSelect={() => move(i, 1)}>
                      Move down
                    </MenuItem>
                    <MenuSeparator />
                    <MenuItem icon={<Trash size={16} />} destructive onSelect={() => void askDelete(c)}>
                      Delete
                    </MenuItem>
                  </MenuContent>
                </Menu>
              }
            />
          ))}
      <Button variant="ghost" size="sm" leading={<FolderSimplePlus size={16} />} onClick={onNew} className="mt-1 justify-start px-2.5">
        New category
      </Button>
    </nav>
  );
}

function NavItem({
  active,
  onClick,
  icon,
  label,
  count,
  menu,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  count: number;
  menu?: React.ReactNode;
}) {
  return (
    <div className={cn('group flex h-9 items-center rounded-md pr-1', active ? 'bg-selected text-accent' : 'text-ink-2 hover:bg-hover hover:text-ink')}>
      <button
        type="button"
        onClick={onClick}
        aria-current={active ? 'page' : undefined}
        className="flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-md pl-2.5 text-left text-ui font-medium outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <span className="flex w-[18px] shrink-0 justify-center">{icon}</span>
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <span className={cn('tabular shrink-0 pr-1.5 text-meta', active ? 'text-accent' : 'text-ink-3')}>{count}</span>
      </button>
      {menu}
    </div>
  );
}

/* --------------------------------------------------------------- article rows */

function ArticleRow({ article: a, category }: { article: KbArticleSummary; category?: KbCategory }) {
  const votes = a.helpfulYes + a.helpfulNo;
  return (
    <li className="border-b border-line last:border-b-0">
      <Link
        to="/kb/$articleId"
        params={{ articleId: a.id }}
        className={cn('block px-5 py-3 transition-colors hover:bg-hover/60 focus-visible:bg-hover focus-visible:outline-none', ROW_GRID)}
      >
        <div className="min-w-0">
          <div className="truncate text-ui font-medium text-ink">{a.title || 'Untitled article'}</div>
          <div className="mt-0.5 truncate text-meta text-ink-2">{a.excerpt || 'No summary yet'}</div>
        </div>
        <div className="hidden min-w-0 items-center gap-1.5 text-meta text-ink-2 lg:flex">
          {category ? (
            <>
              <CategoryIcon name={category.icon} size={15} className="shrink-0 text-ink-3" />
              <span className="truncate">{category.name}</span>
            </>
          ) : (
            <span className="text-ink-3">No category</span>
          )}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-ink-3 lg:contents">
          <span className="lg:block">
            <Badge tone={a.status === 'Draft' ? 'note' : 'success'}>{a.status}</Badge>
          </span>
          <span className="tabular lg:text-right lg:text-ui lg:text-ink">
            {a.views.toLocaleString()}
            <span className="lg:hidden"> views</span>
          </span>
          <span className="tabular lg:text-right lg:text-ui lg:text-ink" title={votes ? `${a.helpfulYes} of ${votes} found this helpful` : undefined}>
            {percent(a.helpfulYes, votes)}
            <span className="lg:hidden"> helpful</span>
          </span>
          <span className="tabular lg:text-right">{timeAgo(a.updatedAt)}</span>
        </div>
      </Link>
    </li>
  );
}

function ArticleListSkeleton() {
  return (
    <div>
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i} className={cn('border-b border-line px-5 py-3.5 last:border-b-0', ROW_GRID)}>
          <div className="flex flex-col gap-2">
            <Skeleton className="h-3.5" style={{ width: `${45 + ((i * 29) % 35)}%` }} />
            <Skeleton className="h-3" style={{ width: `${55 + ((i * 13) % 30)}%` }} />
          </div>
          <Skeleton className="hidden h-3 w-24 lg:block" />
          <Skeleton className="hidden h-5 w-16 rounded-full lg:block" />
          <Skeleton className="hidden h-3 w-10 justify-self-end lg:block" />
          <Skeleton className="hidden h-3 w-10 justify-self-end lg:block" />
          <Skeleton className="hidden h-3 w-12 justify-self-end lg:block" />
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ category dialog */

type CategoryValues = { id?: string; name: string; description: string; icon: string | null };

function CategoryDialog({
  open,
  category,
  onClose,
  onSubmit,
}: {
  open: boolean;
  category: KbCategory | null;
  onClose: () => void;
  onSubmit: (values: CategoryValues) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      {open && <CategoryForm key={category?.id ?? 'new'} category={category} onClose={onClose} onSubmit={onSubmit} />}
    </Dialog>
  );
}

function CategoryForm({ category, onClose, onSubmit }: { category: KbCategory | null; onClose: () => void; onSubmit: (values: CategoryValues) => void }) {
  const [name, setName] = useState(category?.name ?? '');
  const [description, setDescription] = useState(category?.description ?? '');
  const [icon, setIcon] = useState<string>(category?.icon ?? 'BookOpenText');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    onSubmit({ id: category?.id, name: clean, description: description.trim(), icon });
    onClose();
  };

  return (
    <DialogContent size="sm">
      <form onSubmit={submit}>
        <DialogHeader title={category ? 'Rename category' : 'New category'} description="Categories group articles in the Help Center." />
        <DialogBody className="flex flex-col gap-4">
          <Field label="Name" htmlFor="kb-category-name">
            <Input id="kb-category-name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Getting started" maxLength={80} />
          </Field>
          <Field label="Description" htmlFor="kb-category-description" hint="One line, shown under the name in the Help Center.">
            <Input id="kb-category-description" value={description} onChange={e => setDescription(e.target.value)} maxLength={300} />
          </Field>
          <Field label="Icon">
            <div role="radiogroup" aria-label="Icon" className="flex flex-wrap gap-1.5">
              {CATEGORY_ICON_NAMES.map(n => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={icon === n}
                  aria-label={n}
                  onClick={() => setIcon(n)}
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-md border transition-colors',
                    icon === n ? 'border-accent bg-selected text-accent' : 'border-line text-ink-2 hover:bg-hover hover:text-ink',
                  )}
                >
                  <CategoryIcon name={n} size={18} />
                </button>
              ))}
            </div>
          </Field>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!name.trim()}>
            {category ? 'Save' : 'Create category'}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
