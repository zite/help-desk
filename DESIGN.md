# Help Desk: product and design brief

Help Desk is a customer support desk for a business's support team, plus a public
Help Center for its customers. It has the full capability set of a modern desk
(shared inbox, queues and views, SLAs, macros, internal notes, customers and
organizations, knowledge base, CSAT, reports) with a calm, fast, keyboard-first
feel modelled on the best-designed tool in the category (Plain), at a business-app
type scale. This file is the source of truth for every screen. Read it fully
before writing UI.

Two apps share one database:

| App | Dir | Access | Who |
| --- | --- | --- | --- |
| Help Desk | `apps/help-desk` | internal | support agents and admins |
| Help Center | `apps/help-center` | external | customers: read articles, submit and follow requests |

---

## 1. Point of view

1. **Inbox zero is the product.** Everything bends toward clearing the queue: one
   key per action, the next ticket opens the moment you finish one.
2. **Three panes, one rhythm.** Queues · ticket list · conversation, with a
   collapsible customer panel on the right. Nothing opens in a new page that could
   open in place.
3. **Instant, always.** Every write is optimistic: the screen changes on keypress,
   the server catches up. A reply appears in the thread before the request lands.
   Never block on a spinner for something the user just did.
4. **Colour means something or it isn't there.** Neutral porcelain ground, ink
   text, one lagoon-teal accent (primary button, links, focus, current queue).
   Red only for breached SLA and urgent; amber for "at risk" and internal notes.
5. **Words before glyphs.** Status and priority show their name next to their
   mark wherever there is room.
6. **The customer is a person.** Avatars with initials, the organization and its
   tier, their other conversations, all one glance away.
7. **Editorial calm.** A serif (Newsreader) for page titles, big numbers and the
   Help Center hero. Geist for everything else.

### Never
- No indigo/violet, no shadcn default look (`bg-muted`, `text-muted-foreground`,
  `rounded-md border shadow-sm` cards). Do **not** import
  `@project/components/ui/*` or `@project/ui`. Use the kit in `src/ui`.
- No lucide icons. Icons are Phosphor (`@phosphor-icons/react`), size 16–18 in rows,
  weight `regular`; `duotone` 22 for empty states only.
- No Tailwind palette literals (`text-red-500`, `bg-amber-400`, `text-gray-*`).
  Tokens only (§5). No opacity-faded text (`text-ink/60`): use `ink-2` / `ink-3`.
- No emoji in UI chrome. No card grid holding 1–2 cards. No lone spinners.
- No monospace except ticket numbers (`#1042`) and keys.

---

## 2. Vocabulary (use exactly these words in UI copy)

| Concept | Word | Notes |
| --- | --- | --- |
| A customer conversation | **Ticket** | shown as `#1042` |
| Customer-visible message | **Reply** | |
| Agent-only message | **Internal note** (short: **Note**) | amber |
| Saved filter set | **View** | shown under Queues |
| Built-in filtered list | **Queue** | Your inbox, Unassigned, All open, At risk, Pending, Snoozed, Solved |
| Canned response | **Macro** | |
| Time target | **SLA** | "First reply due in 2h", "Breached 15m ago" |
| Hide until later | **Snooze** | "Snoozed until Mon 9:00" |
| Satisfaction rating | **CSAT** / "Rating" | Good / Bad |
| Support person | **Agent** | roles Admin, Agent |
| Company | **Organization** | tiers Standard, Business, Enterprise |
| Help articles | **Knowledge base** (agent side), **Help Center** (customer side) |

Statuses: **New** (no agent reply yet), **Open** (needs us), **Pending** (waiting on
the customer), **On hold** (waiting on a third party), **Solved**, **Closed**
(solved and locked). Priorities: **Urgent, High, Normal, Low**.

Tone: plain, warm, specific. Sentence case everywhere ("New ticket"). Empty states
say what the surface is for and offer one next step. Inbox zero: "You're all caught
up."

---

## 3. Help Desk information architecture

Top bar (52px, `bg-card border-b`): Logo + "Help Desk" · **Inbox · Customers ·
Knowledge base · Reports · Settings** · search (⌘K) · **New ticket** (C) · account menu.

| Route | Page | Owner |
| --- | --- | --- |
| `/` → `/inbox/mine` | redirect | core |
| `/inbox/:queue/:ticketId?` | three-pane inbox. `queue` = `mine` `unassigned` `open` `risk` `pending` `snoozed` `solved` `all`, `team-<id>`, `view-<id>` | core |
| `/tickets/:ticketId` | full-width ticket (same `TicketView` as the inbox pane) | core |
| `/customers` `/customers/:id` | customers table, customer profile | customers agent |
| `/organizations` `/organizations/:id` | organizations table, organization profile | customers agent |
| `/kb` `/kb/:articleId` | knowledge base: categories + articles list, article editor | kb agent |
| `/reports` | reports | reports agent |
| `/settings/:section` | general, agents, teams, tags, macros, sla, views | settings agent |

Keyboard (global): `⌘K` palette · `C` new ticket · `/` search · `?` shortcuts ·
`G` then `I` inbox, `C` customers, `K` knowledge base, `R` reports, `S` settings.
Inbox: `J/K` next/prev ticket · `R` reply · `N` note · `E` solve · `S` status ·
`P` priority · `A` assign · `I` assign to me · `L` tags · `H` snooze · `M` macro ·
`]` toggle customer panel · `⌘↵` send · `⌘⇧↵` send and solve · `Esc` leave composer.

## 4. Layout

- Shell: `h-dvh flex flex-col`; top bar; `<main className="min-h-0 flex-1">`. Pages
  scroll inside their own regions.
- Inbox: queue rail `w-[232px]` `bg-paper` · list `w-[400px] bg-card border-x` ·
  conversation `flex-1 bg-card` · customer panel `w-[320px] bg-paper border-l`
  (hidden below `xl`, toggle with `]`). Below `lg` the rail collapses into a queue
  menu in the list header; below `md` the list and conversation are one stack.
- Other pages: `<PageHeader eyebrow title description actions tabs />` then
  `<PageBody>`; padding `px-5 sm:px-8`. Reading pages may center at
  `max-w-[1080px]` (`<PageBody narrow>`).
- Content sits in `<Card>` (card bg, 12px radius, hairline). Nested panels use
  `bg-sunken` wells, never a third border.
- Mobile works: stacks, near-full-width dialogs, visible `⋯` instead of hover-only.

---

## 5. Tokens (Tailwind classes)

Surfaces: `bg-paper` (ground) · `bg-card` · `bg-sunken` (wells, table heads) ·
`bg-hover` · `bg-pressed` · `bg-selected` (teal wash: selected list row, current
queue). Lines: `border-line` · `border-line-strong` · `border-control` (inputs).
Text: `text-ink` · `text-ink-2` · `text-ink-3`. Accent: `bg-accent text-on-accent`
(primary button), `text-accent` (links, current nav), `ring-accent` (focus).
Tones (text + `bg-<tone>/10` washes): `success warning danger info`.
Note: `bg-note border-note-line text-note-ink` (internal notes, amber).

Type scale (**business app**): `text-micro` 11/14 uppercase labels ·
`text-meta` 13/18 · `text-ui` 14/20 (rows, menus, controls) · `text-body` 15/23
(prose, messages, inputs) · `text-title` 17/24 semibold (card titles, ticket
subject in list header) · `font-display text-display-sm` 24/30 · `font-display
text-display` 32/38 (page titles) · `font-display text-display-lg` 44/48 (hero
numbers). Numbers: add `tabular`. Ticket numbers: `font-mono text-[12.5px] text-ink-3`.

Metrics: table rows 46px · inbox rows ~76px (2 lines + meta) · buttons sm 32 / md
36 · inputs 36 · icons 16–18 · card padding 20–24.

Radii: `rounded-xs` 4 · `rounded-sm` 6 · `rounded-md` 8 (buttons, inputs) ·
`rounded-lg` 12 (cards, popovers) · `rounded-xl` 16 (dialogs).
Shadows: `shadow-hairline` · `shadow-raised` · `shadow-pop` (popovers, dialogs).
Motion: `animate-pop-in`, `animate-rise-in`, `animate-fade-in`, `animate-dialog-in`.
Quick and quiet (120–220ms).

---

## 6. The kit (`apps/help-desk/src/ui`, `src/glyphs`, `src/lib`)

Import by relative path. Do not modify kit files from a feature folder; build what
you need inside your folder and mention it in your report.

- `ui/cn` `cn(...)`.
- `ui/Button` `<Button variant="primary|secondary|ghost|quiet|danger|link" size="xs|sm|md|lg" icon leading trailing loading asChild>`. One `primary` per region.
- `ui/Kbd` `<Kbd keys="mod+enter" />`. `ui/Tooltip` `<Tooltip content shortcut>`.
- `ui/Popover`, `ui/Menu` (`Menu, MenuTrigger, MenuContent, MenuItem(icon, shortcut, destructive), MenuCheckboxItem, MenuLabel, MenuSeparator`).
- `ui/Dialog` `Dialog, DialogContent(size sm|md|lg, label), DialogHeader(title, description), DialogBody, DialogFooter`. `useConfirm()` from `lib/confirm` for destructive confirms.
- `ui/Form` `Input, Textarea, Field(label, hint, error), SearchField, Switch, Checkbox, Segmented, Select (native, styled)`.
- `ui/Tabs` `<Tabs items=[{value,label,count}] value onChange />`.
- `ui/Avatar` `Avatar({name, size})` initials on a stable tint, `AvatarStack`.
- `ui/Chip` `Badge(tone, dot)`, `Count`, `TagChip(name)`.
- `ui/Layout` `PageHeader, PageBody(narrow), Card(padded), Section(title,count,action), Skeleton, ListSkeleton, EmptyState(icon,title,description,action), FactRow(label)`, `Table` helpers `TableHead`, `Th`, `Tr`, `Td`.
- `ui/OptionPicker` searchable popover list: `options=[{value,label,icon?,hint?}] value onChange trigger multiple?`.
- `glyphs` `StatusGlyph(status)`, `StatusLabel(status)`, `PriorityGlyph(priority)`, `PriorityLabel`, `ChannelIcon(channel)`, `SlaChip(ticket)`, `Logo`.
- `lib/format` `timeAgo, shortDate, dateTime, duration(mins), plural, percent, initials`.
- `lib/constants` `STATUSES, PRIORITIES, CHANNELS, OPEN_STATUSES, TIERS`.
- `lib/errors` `errorMessage(e, fallback)`.
- `lib/workspace` `useWorkspace()`: reference data from the `bootstrap` server function, indexed — `me, agents, agentById, teams, teamById, tags, macros, slaPolicies, settings, views, counts`.
- `lib/queries` react-query hooks + `qk` key factory. `lib/mutations` optimistic writes.
- `lib/hotkeys` `useHotkeys(map, deps)`, `isMac`.

## 7. Patterns

**Page header.** Eyebrow (section name), serif title, one-line description in
`ink-2`, actions on the right (one primary).

**Tables.** Head row `bg-sunken text-micro uppercase font-semibold text-ink-3`,
rows 46px `text-ui`, hairline separators, hover `bg-hover/60`, name column first.
Click a row to open. On mobile, stacked rows.

**Inline editing.** A property is a button opening its picker
(`rounded-sm px-2 hover:bg-hover`). Empty shows the action in `ink-3` ("Add tag").

**Writes. Snappy and optimistic, always.**
1. `onMutate`: cancel queries, patch every cache that shows the record (list rows,
   detail, counts), keep the previous snapshot.
2. Call the server function.
3. `onError`: restore the snapshot, `toast.error(errorMessage(e, 'Couldn’t …'))`.
4. `onSettled`: invalidate in the background (never await it in the UI).
Creating a record: insert a temp row with a `tmp-` id immediately, swap the real id
on success. Success toasts only when the result isn't visible on screen; destructive
actions get Undo in the toast.

**Dates.** `timeAgo` for activity, `shortDate` for dates, SLA as relative due time.

**Charts** (recharts). Ink for the primary series, accent for the current/emphasis
series, `line-strong` dashed gridlines, tones for semantic series. No gradients.

**Empty states.** `EmptyState` with a Phosphor icon (22, duotone), serif headline,
one sentence, one action.

**Loading.** Skeletons shaped like the content.

**Accessibility.** Buttons are buttons; icon buttons have `aria-label`; focus rings
visible; colour is never the only signal.

## 8. Data rules

- Server functions: one per file in `apps/<app>/src/functions/*.functions.ts`, built
  with `signedInFn` / `publicFn` from `zitejs/start` and a zod `.validator`, and
  called through React Query hooks (`lib/queries`, `lib/mutations` and the
  feature folders). Shared server helpers in `apps/<app>/src/server/*.ts`.
- Foreign keys are **text** columns holding record ids (`customerId`, `assigneeId`,
  `teamId`, `organizationId`, `ticketId`, `categoryId`). Unset text is `''` or null:
  map both to `null` on the way out. SQL joins cast the uuid side:
  `c.id::text = t."customerId"`.
- `Tickets.tags` is a comma-separated lowercase list (`billing,refund`).
  `Tags` holds the catalogue (name, colour).
- SQL uses SDK names: tables PascalCase quoted (`"Tickets"`, `"SlaPolicies"`),
  fields camelCase quoted (`"assigneeId"`), system columns `id, created_at,
  updated_at` unquoted. Aggregates come back as strings: `Number()` them.
  Datetimes come back as ISO strings.
- `findAll` ignores `sort`: order in SQL. `findAll` caps at 2000.
- A ticket's open time is `COALESCE(t."openedAt", t.created_at)`. `created_at` is
  system-set and can't be backdated, so sample history lives in `openedAt`; every
  "opened", SLA and report query reads the coalesce.
- The acting agent always comes from the session (`getMe(context)` in
  `src/server/agents.ts`), never from input.
- Every ticket change appends an `Event` message ("Ana set status to Solved") so
  the timeline tells the story.
- SLA: on create (and priority change) `firstResponseDueAt` / `resolutionDueAt` =
  `created_at` + the active policy's minutes for that priority. First response =
  first public agent reply. Breached = due passed before the event. At risk = due
  within 60 minutes.
