# Contributing

Thanks for taking the time. This is a **Zite solution** (a database plus 2 apps), so
contributing to it is a little different from a library, and mostly easier.

## What we're looking for

- **Bug fixes**, especially in queue counts, SLA due times, reports SQL and the
  Help Center's request flow.
- **Filters, report cards, settings.** Additive work that fits the existing shapes.
- **Accessibility and keyboard** fixes. The desk is meant to be usable without a
  mouse; anywhere it is not is a bug.
- **Copy and clarity.** This template is read by people who just installed it. If
  a label or empty state confused you, it will confuse them. `DESIGN.md` has the
  vocabulary.

Please open an issue before a large change, so we can agree the shape first.

## Getting a workspace to develop against

Server functions in `src/functions/` run on Zite's runtime, not on your machine,
and there is no local database, so you need a workspace of your own before the
apps will load data. Install the solution into one by following
[Install it in your own workspace](README.md#install-it-in-your-own-workspace).
It takes a few minutes, and the first visit to the Help Desk loads the Tidepool
sample to work against.

Then make changes in a Zite sandbox on that workspace, over MCP with your coding
agent or in the Zite editor: edit, `check_app`, `commit`, and `publish_app` to try
the result. To bring a change back here, copy the files out of the sandbox into
your fork.

Locally you can install, check and build:

```bash
npm install
npm run check
npm run build
```

## Before you open a pull request

```bash
npm run check    # zitejs check: route tree, type-check, loader rules, both apps
npm run build    # vite build, both apps
```

CI runs the same two commands after `npm ci`.

**A clean check is not proof.** SQL identifier mistakes and bad joins only
surface at runtime, because `zite.sql()` takes strings. Exercise the server
functions you touched against a real workspace and check the logs before calling
it done.

## House rules for the code

These are load-bearing. See
[Decisions worth knowing](README.md#decisions-worth-knowing-before-extending-it)
for the why, and `DESIGN.md` for the UI rules.

- **Never trust an id for who is acting.** Help Desk functions call `getMe` (and
  `assertAdmin` for desk-wide settings); Help Center functions go through
  `findCaller` / `loadOwnedTicket`.
- **Give every server function a `.validator`.** Use `signedInFn` unless the data
  is meant for anyone (published articles), and keep `publicFn` read-mostly.
- **Change tickets through `applyTicketPatch`.** It keeps SLA due times right and
  writes the timeline event.
- **Foreign keys are text.** Cast the uuid side in joins
  (`c.id::text = t."customerId"`), and remember unset text is `''` or null.
- **Write in small batches.** The live database rejects write bursts.
- **Keep writes optimistic.** Patch the caches, roll back on error, refetch in the
  background.
- **Match the surrounding style.** No formatter is enforced; the existing code is
  the spec.

## Licence

By contributing you agree your work is licensed under the [MIT Licence](LICENSE).
