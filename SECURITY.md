# Security Policy

## Reporting a vulnerability

**Please do not open a public issue for a security problem.**

Report it privately through
[GitHub's advisory form](https://github.com/zite/help-desk/security/advisories/new),
or email **security@zite.com**. We will acknowledge within three working days and
keep you updated until it is resolved. If you would like credit in the advisory,
say so and we will include you.

## Scope

This repository is a **template**. It is installed into a workspace that you run,
so a report against it is about the application code here: server function
authorization, one customer seeing another's requests, internal notes reaching
the Help Center, injection through ticket or article content, that kind of thing.

Vulnerabilities in the **Zite platform itself** (auth, the server runtime,
hosting) go to security@zite.com too, but say which you mean.

## What we already know and treat as by design

- The sample data is public content: a fictional company, Tidepool, with people
  and organizations on the reserved `.example` TLD.
- Every organization member who can open the Help Desk is an agent and can read
  every ticket, customer and internal note. Roles only separate who can change
  desk-wide settings.
- The Help Center matches a signed-in person to a customer by email. Anyone who
  can sign in with an address sees that address's requests. Which strangers can
  sign in to an external app is a per-install policy, not a code-level guarantee.
- Article view counts and "Was this helpful?" votes are public server functions
  with no sign-in, so anyone can inflate them. They are a signal, not a metric to
  rely on.

## Supported versions

This is a template rather than a released library. Fixes land on `main` and you
pick them up by merging. There are no maintained release branches.
