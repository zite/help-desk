<p align="center">
  <img alt="The Help Center: search, topics and popular articles" src=".github/assets/help-center-home.png">
</p>

<h3 align="center">Help Desk</h3>

<p align="center">
  Open-source customer support: a shared inbox for your team and a Help Center for your customers.
  <br/>
  An open alternative to <b>Zendesk</b>, <b>Help Scout</b> and <b>Freshdesk</b>.
</p>

<p align="center">
  <a href="#whats-in-it">Features</a> ·
  <a href="#install-it-in-your-own-workspace">Install</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#local-development">Development</a> ·
  <a href="https://developers.zite.com">Zite docs</a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-131217"></a>
  <a href="https://github.com/zite/help-desk/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/zite/help-desk?color=7c5cf0"></a>
  <a href="https://www.npmjs.com/package/zitejs"><img alt="Built on Zite" src="https://img.shields.io/badge/built%20on-Zite-1f5c46"></a>
</p>

---

## What this is

Tickets, queues, SLAs, macros, a knowledge base and reports for a support team,
plus a public Help Center where customers read articles and follow their own
requests.

This is a **Zite solution**, meaning a workspace you install into your own
[Zite](https://zite.com) account and then edit. Zite provides the Postgres
database, the server runtime, auth and hosting. Everything above that is the
~24,000 lines of TypeScript in this repository.

Two apps share one database:

| App | Directory | Who uses it | Access |
| --- | --- | --- | --- |
| **Help Desk** | `apps/help-desk` | Support agents and admins: work the inbox, reply, manage customers, write articles, read reports, configure the desk | Internal (organization members) |
| **Help Center** | `apps/help-center` | Customers: browse and search articles, submit requests, follow and rate them | External (public to read, sign-in to submit) |

The first time someone opens the Help Desk and it has no tickets, it loads a
sample desk for a fictional scheduling product, Tidepool, so there is something
to look at. See [Install](#install-it-in-your-own-workspace) for what it creates.

---

## What's in it

### For agents (Help Desk)

- **Inbox.** Three panes (queues, ticket list, conversation) with a collapsible
  customer panel. Built-in queues: Your inbox, Unassigned, All open, At risk,
  Pending, Snoozed, Solved and All tickets, plus one queue per team and any saved
  views. Search the list and sort by waiting time, recent activity, priority, SLA
  or creation date.
- **Tickets.** Statuses New, Open, Pending, On hold, Solved and Closed; priorities
  Urgent, High, Normal and Low; channels Email, Help center, Chat and Phone. Change
  status, priority, assignee, team, tags, subject or requester inline, or snooze a
  ticket until a set time. Every change adds an event to the timeline ("Maya set
  status to Solved"). Select several tickets to assign, set status or priority, or
  solve them together.
- **Replies and internal notes.** One composer for public replies and amber internal
  notes. Replies add your signature, move the ticket to Pending unless you choose
  another status, and assign an unowned ticket to you. Send and solve in one step.
  Closed tickets take notes but not replies.
- **Macros.** Canned replies with a `{{first_name}}` merge tag that can also set the
  status and priority and add tags. The picker lists the most used first.
- **SLAs.** First-reply and resolution targets per priority. Due times are set when
  a ticket opens and recalculated when its priority changes; the At risk queue
  shows tickets due within the hour.
- **New tickets for customers.** Log a phone call or start an outbound conversation
  for an existing customer, or for a new one from a name and email.
- **Customers and organizations.** Tables and profiles with inline editing, each
  person's tickets and CSAT, and organizations with tiers (Standard, Business,
  Enterprise), their people and notes.
- **Knowledge base.** Categories you can reorder and articles written in Markdown
  with a preview, autosave, draft and published states, view counts and
  "Was this helpful?" totals. Published articles appear in the Help Center.
- **Reports.** For the last 7, 30 or 90 days, filtered by team or agent: tickets
  created and solved, median first reply and resolution, SLA attainment and CSAT,
  each against the previous period; daily volume; backlog by status; tickets by
  channel; a per-agent table; top tags and recent feedback.
- **Settings.** Company name, Help Center title and tagline, support email, the
  CSAT survey switch; agents and roles (Admin, Agent); teams; tags (renaming one
  updates every ticket, macro and view); macros; SLA policies; and saved views.
  Each agent sets their own reply signature.
- **Everywhere:** ⌘K command palette that searches tickets, customers,
  organizations and articles; `?` for every shortcut; single-key actions in the
  inbox (`J`/`K`, `R` reply, `N` note, `E` solve, `A` assign, `H` snooze, `M`
  macro); light, dark and system themes; layouts down to phone width.

### For customers (Help Center)

<p align="center">
  <img alt="A Help Center category with its articles" src=".github/assets/help-center-category.png">
</p>

- Browse topics, see the most viewed articles, and search published articles by
  title, excerpt and body.
- Read an article with related articles from the same category, and say whether
  it helped.
- Sign in to submit a request. While you type a subject, matching articles are
  suggested. An optional topic (billing, technical problem, how-to) tags the
  ticket, and an unsent draft survives a page reload.
- Follow every request you have made under My requests, with statuses written
  for the customer ("Awaiting our reply", "Awaiting your reply"). Reply to a
  request, which reopens it if it was pending or solved, and rate a solved one
  Good or Bad with a comment. Internal notes and timeline events never show.

<p align="center">
  <img alt="A Help Center article with related articles" src=".github/assets/help-center-article.png">
</p>

---

## Install it in your own workspace

**The quickest way:** start it from
[zite.com/marketplace/help-desk](https://www.zite.com/marketplace/help-desk). It
is the same code, and the listing has a read-only demo. An agent connected to the
Zite MCP can do the same with `use_solution` and the slug `help-desk`.

**From this repo, with an agent.** Zite apps are built by pointing a coding agent
at the platform over MCP, and installing one from source works the same way.

**1. Connect the Zite MCP server to your agent.**

```bash
claude mcp add --transport http zite https://mcp.zite.com/mcp
```

(Cursor, VS Code and any other MCP client work the same way. See
[the Zite quickstart](https://developers.zite.com/quickstart).)

**2. Give it this prompt.**

> Install https://github.com/zite/help-desk into a new Zite workspace.
>
> 1. `create_workspace` named "Help Desk", then `create_sandbox` on it.
> 2. Read `zite.schema.json` from the repo and create all 13 tables with
>    `create_table`, passing each field's `definition` (`name`, `type`, `template`)
>    straight through. Do this before creating any app: `create_app` and
>    `check_app` refresh `zite.schema.json` from the live database.
> 3. `create_app` "Help Desk" (internal) and "Help Center" (external). Use those
>    names exactly: they produce `apps/help-desk` and `apps/help-center`, which is
>    what this repo uses.
> 4. Copy the repo's files over `/workspace`. In every `apps/*/zite.config.json`,
>    keep the `id` the tool wrote and take everything else from the repo. In the
>    root `zite.config.json`, keep the sandbox's `project` and `runtime`.
> 5. `npm install --ignore-scripts --no-audit --no-fund`.
> 6. `check_app`, `commit`, then `publish_app` both apps.

**3. Open the Help Desk.** The first person to open it becomes an Admin. On a desk
with no tickets, the first visit loads the Tidepool sample: 5 sample agents (plus
you), 3 teams, 6 organizations, 12 customers, 66 tickets (18 current ones, some
assigned to you, and 48 solved or closed over the past month so reports have
history), 11 tags, 4 SLA policies, 6 macros, 3 shared views, and 5 Help Center
categories with 16 articles (14 published, 2 drafts). All sample domains are on
the reserved `.example` TLD.

There is no button to remove the sample. Delete its rows from the workspace's
tables, but keep at least one ticket of your own first: the desk loads the sample
again whenever it opens with no tickets at all.

<details>
<summary>Setting it up for your own team</summary>

1. **Publish both apps.** The Help Desk is internal, so every agent must be a
   member of your Zite organization. The Help Center is external: anyone can read
   it, and customers sign in to submit and follow requests.
2. **Make it yours.** Under Settings → General, set your company name, Help Center
   title, tagline and support email (shown in the Help Center footer and on the
   request form), and choose whether solved requests ask for a rating.
3. **Agents and teams.** An agent record is created the first time each person
   opens the Help Desk. Admins set roles, teams and who is active under Settings →
   Agents, and change teams, tags, macros, SLA targets and settings. Agents can
   work tickets and edit customers, articles and their own views.
4. **Knowledge base.** Replace the Tidepool categories and articles with your own.
   Only published articles reach the Help Center.
5. **Customers** are matched by email. A customer who signs in to the Help Center
   with the same email as an existing customer sees that customer's tickets. A new
   one gets a customer record, linked to the organization whose domain matches
   their email.

There are no secrets or integrations to configure.

</details>

---

## How it works

A Zite workspace is **one database with one or more apps on top of it**. Each app
is a [TanStack Start](https://tanstack.com/start) app on React 19. The split that
matters:

| Part | Where it runs |
| --- | --- |
| `apps/*/src/routes/` | File routes. `__root.tsx` is the document shell; `_app.tsx` is the layout, `ssr: 'data-only'`, so pages render in the browser while loaders can read on the server. |
| `apps/*/src/functions/*.functions.ts` | Server functions on Zite's runtime, one per file, built with `signedInFn` / `publicFn` from `zitejs/start` and a zod `.validator`. |
| `apps/*/src/server/` | Server-only helpers the functions share: who is asking, SQL, ticket patches, reports, the sample data. |
| `apps/*/src/` (the rest) | The browser: pages, features, the app's own UI kit (`src/ui`), React Query hooks. |
| `packages/components` | A vendored shadcn/ui kit from the Zite template. Neither app imports it. |
| `.zite/`, `apps/*/.zite/` | Generated: typed database client, roles, app metadata. Never edited by hand. |

Pages call server functions directly (`listTickets({ data })`) through TanStack
Query, and server functions reach the database with `import { zite } from 'zitejs/db'`.
The Help Center prefetches its public pages with route loaders and `queryOptions`.
51 server functions: 40 in the Help Desk (all signed in) and 11 in the Help Center
(6 public, 5 for signed-in customers).

```
help-desk/
├── apps/
│   ├── help-desk/             the agent console (internal)
│   │   ├── src/routes/        14 routes
│   │   ├── src/functions/     40 server functions
│   │   ├── src/server/        shared server code, incl. the Tidepool sample
│   │   ├── src/features/      inbox, customers, kb, reports, settings
│   │   └── src/ui/            the app's own component kit
│   └── help-center/           the customer site (external)
│       ├── src/routes/        8 routes
│       ├── src/functions/     11 server functions
│       └── src/server/        articles, requests, settings
├── packages/
│   └── components/            shadcn/ui, vendored (unused by the apps)
├── zite.schema.json           13 tables, the database as a file
└── DESIGN.md                  the product and design brief
```

There are no automations: nothing runs on a schedule.

## The data model

13 tables. `Tickets` is the centre: a customer's conversation, with its status,
priority, owner and SLA clock.

```
Organizations ──< Customers ──< Tickets >── Agents (assignee) >── Teams
                                   │  └─< Messages (Reply · Note · Event)
                                   └── Tags (comma-separated on the ticket; Tags is the catalogue)
Categories ──< Articles
Macros · SLA Policies · Views · Settings
```

### Decisions worth knowing before extending it

**The acting agent comes from the session.** Every Help Desk function starts with
`getMe(context)` (`src/server/agents.ts`), which finds the agent by sign-in email
and creates the record on a first visit. Settings, agents, teams, tags, macros, SLA
policies and view order also call `assertAdmin`. No function trusts an id it is
handed for who is acting.

**Help Center callers are customers matched by email.** `findCaller` looks up the
`Customers` row by the signed-in email, and every request read or write goes
through `loadOwnedTicket`, which answers "not found" for a ticket that is missing
and for one that belongs to someone else, so ids cannot be probed. Customers only
ever see `Reply` messages from customers and agents.

**Every input is validated.** Each server function declares a zod `.validator`,
and handlers re-check what they depend on (a closed ticket refuses replies; a
category with articles cannot be deleted). The apps import zod's v3 API from the
zod 4 package (`zod/v3`).

**Every change writes a timeline event.** `applyTicketPatch` (`src/server/patch.ts`)
is the one place ticket fields change, for single and bulk edits, and appends an
`Event` message per change so the conversation tells the story.

**SLA due times are stored, not computed.** `firstResponseDueAt` and
`resolutionDueAt` are written on create and on a priority change from the active
policy. Breached and At risk are queries against those columns, and Snooze is a
`snoozedUntil` timestamp, so nothing needs a scheduled job.

**A ticket's open time is `COALESCE("openedAt", created_at)`.** `created_at` is
set by the system and cannot be backdated, so the sample's history lives in
`openedAt`. Every "opened", SLA and report query reads the coalesce.

**Foreign keys are text columns.** Joins cast the uuid side
(`c.id::text = t."customerId"`), and unset text is `''` or null; helpers map both
to `null`. `Tickets.tags` is a comma-separated lowercase list.

**Writes are optimistic.** The UI patches every cached list, detail and count on
keypress, rolls back on error, and refetches in the background. `DESIGN.md`
section 7 describes the pattern.

**No email in or out.** The desk does not send replies by email or receive
email. Customers read replies in the Help Center under My requests. The "Email"
channel is a label, and the auto-close setting under Settings → General is stored
but nothing acts on it yet.

---

## Local development

Server functions run on Zite's runtime against a workspace database. There is no
local database or runtime mode, so development happens against a real
workspace: install the solution (above), then edit in a Zite sandbox over MCP or
in the Zite editor, `check_app`, `commit`, and `publish_app`.

Locally you can install, check and build:

```bash
npm install
npm run check    # zitejs check: route tree, type-check and loader rules for both apps
npm run build    # vite build of both apps
```

Both run offline. CI (`.github/workflows/ci.yml`) runs `npm ci`, `npm run check`
and `npm run build` on every pull request.

---

## Tech stack

React 19 · [TanStack Start](https://tanstack.com/start), Router and Query ·
TypeScript · Vite · Tailwind CSS 3 · Radix · [Phosphor Icons](https://phosphoricons.com) ·
react-markdown · Recharts · cmdk · sonner · zod 4 ·
[zitejs](https://github.com/zite/zitejs) (database, server functions, auth). A
vendored [shadcn/ui](https://ui.shadcn.com) kit ships in `packages/components`.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for how
to get a workspace to develop against and what we look for in a change. Bugs and
feature ideas go in [Issues](https://github.com/zite/help-desk/issues);
anything security-related goes to [SECURITY.md](SECURITY.md) instead.

## License

MIT. See [LICENSE](LICENSE). Third-party notices in [NOTICE](NOTICE).
