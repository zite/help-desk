import { zite } from 'zitejs/db';

type SeedCategory = { key: string; name: string; slug: string; description: string; icon: string };

type SeedArticle = {
  category: string;
  title: string;
  slug: string;
  excerpt: string;
  status: 'Draft' | 'Published';
  views: number;
  yes: number;
  no: number;
  daysAgo: number;
  body: string;
};

const CATEGORIES: SeedCategory[] = [
  { key: 'start', name: 'Getting started', slug: 'getting-started', description: 'Set up your workspace, invite your team and publish your first schedule.', icon: 'RocketLaunch' },
  { key: 'scheduling', name: 'Scheduling', slug: 'scheduling', description: 'Shifts, locations, time off and swaps.', icon: 'CalendarBlank' },
  { key: 'billing', name: 'Billing and plans', slug: 'billing-and-plans', description: 'Plans, invoices, payment methods and VAT.', icon: 'CreditCard' },
  { key: 'integrations', name: 'Integrations', slug: 'integrations', description: 'Calendars, Slack, payroll and the Tidepool API.', icon: 'PlugsConnected' },
  { key: 'account', name: 'Account and security', slug: 'account-and-security', description: 'Sign-in, two-factor authentication and single sign-on.', icon: 'ShieldCheck' },
];

const ARTICLES: SeedArticle[] = [
  {
    category: 'start',
    title: 'Set up your Tidepool workspace',
    slug: 'set-up-your-tidepool-workspace',
    excerpt: 'Everything to do in your first fifteen minutes, from your time zone to your first location.',
    status: 'Published',
    views: 2380,
    yes: 214,
    no: 11,
    daysAgo: 86,
    body: `Welcome to Tidepool. A few minutes of setup now means your schedules, timesheets and invoices are right from the first week.

## Before you start

You need to be the workspace owner or an admin. If you created the workspace, you're the owner.

## Set up the basics

1. Open **Settings → Workspace**.
2. Check your **business name** and **time zone**. Every shift time is shown in the time zone of its location, so pick the one your head office uses.
3. Choose when your **week starts**. Most teams pick Monday; hospitality teams often prefer the day after their quietest shift.
4. Upload your **logo**. It appears on published schedules, emails to staff and your invoices.

## Add your first location

A location is a place where people work: a shop, a clinic, a warehouse.

1. Go to **Settings → Locations** and select **Add location**.
2. Enter the name and address. The address lets the mobile app check staff in when they arrive.
3. Add the **positions** that work there, such as Barista, Supervisor or Driver.

## What to do next

- Invite your staff so they can see their shifts.
- Create and publish your first schedule.
- Connect your calendar so shifts appear next to everything else.

> **Tip:** You can change any of these settings later. Nothing is sent to staff until you publish a schedule, so feel free to experiment.`,
  },
  {
    category: 'start',
    title: 'Invite staff and assign roles',
    slug: 'invite-staff-and-assign-roles',
    excerpt: 'Add people one at a time or in bulk, and choose what each person can see and change.',
    status: 'Published',
    views: 1640,
    yes: 131,
    no: 9,
    daysAgo: 79,
    body: `Staff need an invite before they can see their shifts, request time off or swap with a colleague.

## Invite people one at a time

1. Go to **Staff** and select **Invite staff**.
2. Enter their name and either an email address or a mobile number.
3. Choose their **locations** and **positions**. This decides which shifts they can be scheduled for.
4. Pick a **role** (see below) and select **Send invite**.

They get a link to set a password and download the mobile app. Invites expire after 14 days; you can resend one from their profile at any time.

## Invite a whole team at once

1. On **Staff**, open the **⋯** menu and choose **Import from CSV**.
2. Download the template, fill in one row per person and upload it.
3. Review the preview. Rows with problems are highlighted so you can fix them before anything is sent.

## Roles

| Role | Can do |
| --- | --- |
| **Owner** | Everything, including billing and deleting the workspace |
| **Admin** | Everything except billing |
| **Manager** | Build and publish schedules and approve time off for their locations |
| **Staff** | See their own shifts, request time off and swap shifts |

> **Tip:** Give shift leads the Manager role for just their location. They can cover the rota on the day without seeing payroll for the rest of the business.

## Remove someone

Open their profile and choose **Archive**. Their past shifts and timesheets stay in your reports, but they can no longer sign in.`,
  },
  {
    category: 'start',
    title: 'Get the Tidepool mobile apps',
    slug: 'get-the-tidepool-mobile-apps',
    excerpt: 'Download the iOS and Android apps so your team can check shifts and clock in on the go.',
    status: 'Published',
    views: 980,
    yes: 72,
    no: 6,
    daysAgo: 64,
    body: `The Tidepool apps for iPhone and Android put the schedule in everyone's pocket. Staff can see upcoming shifts, clock in and out, request time off and pick up open shifts. Managers can approve requests and make quick changes.

## Download the app

1. On the phone, open the **App Store** or **Google Play**.
2. Search for **Tidepool Shifts**.
3. Install the app and sign in with the same email or mobile number your invite was sent to.

The app works on iOS 16 and later and Android 10 and later.

## Turn on notifications

Notifications are how staff hear about new shifts, changes and approved time off.

1. Open the app and go to **Profile → Notifications**.
2. Choose what you'd like to hear about. We recommend leaving **Schedule published** and **Shift changed** on.
3. If your phone asks for permission, select **Allow**.

## Clocking in

When a shift starts, open the app and tap **Clock in**. If your manager has turned on location checks, you need to be within 200 metres of the location. Your timesheet updates as soon as you clock out.

> **Tip:** If the clock-in button is greyed out, check that location services are allowed for Tidepool in your phone's settings.

## Signed in on a lost phone?

Go to **Profile → Devices** on the web and select **Sign out** next to the missing device.`,
  },
  {
    category: 'scheduling',
    title: 'Create and publish a schedule',
    slug: 'create-and-publish-a-schedule',
    excerpt: 'Build a week of shifts, check for conflicts, then publish it to your team in one step.',
    status: 'Published',
    views: 2140,
    yes: 188,
    no: 17,
    daysAgo: 72,
    body: `Schedules in Tidepool are built one week at a time for each location. Nothing is visible to staff until you publish.

## Build the week

1. Open **Schedule** and pick a location and week at the top.
2. Click any empty cell to add a shift. Choose the start and end time, the position and, if you like, a person.
3. Leave the person empty to create an **open shift** that anyone eligible can claim.
4. Drag a shift to move it, or hold **Alt** while dragging to copy it.

To save time, open the **⋯** menu and choose **Copy last week**. You can also save a week as a **template** and apply it to future weeks.

## Check for problems

The bar at the top of the schedule flags anything that needs attention:

- **Overlaps**, when someone is booked in two places at once
- **Time off**, when a shift clashes with approved leave
- **Overtime**, when someone goes over their contracted hours
- **Budget**, when labour cost for the week is above your target

Select a warning to jump straight to the shift.

## Publish

1. Select **Publish** in the top right.
2. Choose whether to notify everyone or only people whose shifts changed.
3. Add an optional note, such as "Stocktake on Thursday, please arrive 15 minutes early".

Staff get an email and a push notification straight away.

> **Tip:** You can keep editing after publishing. Changes are saved as a draft and only go out when you select **Publish changes**, so you can batch several edits into one notification.`,
  },
  {
    category: 'scheduling',
    title: 'Manage time-off requests',
    slug: 'manage-time-off-requests',
    excerpt: 'How staff request leave, how managers approve it, and how allowances are tracked.',
    status: 'Published',
    views: 1320,
    yes: 97,
    no: 14,
    daysAgo: 58,
    body: `Time off in Tidepool keeps holiday, sickness and other leave in one place, so it shows up on the schedule before anyone books a clashing shift.

## Requesting time off (staff)

1. In the app or on the web, open **Time off** and select **Request time off**.
2. Choose the **type** (for example Annual leave or Unpaid), the dates and whether it's a full or part day.
3. Add a note for your manager if you like, then select **Send request**.

You'll get a notification when it's approved or declined.

## Approving requests (managers)

1. Open **Time off → Requests**. Pending requests are listed with the shifts they affect.
2. Select a request to see who else is off that week.
3. Choose **Approve** or **Decline**. Declining asks for a short reason, which is shared with the person.

When you approve a request that overlaps scheduled shifts, Tidepool offers to turn those shifts into open shifts so they can be covered.

## Allowances

Admins can set yearly allowances under **Settings → Time off**. Each type can:

- accrue monthly or be granted up front
- carry over a set number of days into the next year
- count toward payroll or not

> **Tip:** Set a **blackout period** for your busiest weeks. Staff can still ask, but they'll see a warning first, and you'll see the request flagged.

## Correcting a mistake

Open the approved request and select **Edit** or **Cancel**. The person is notified and their balance is updated straight away.`,
  },
  {
    category: 'scheduling',
    title: 'Swap and cover shifts',
    slug: 'swap-and-cover-shifts',
    excerpt: 'Let staff trade shifts or offer them up, with or without a manager signing off.',
    status: 'Published',
    views: 1105,
    yes: 83,
    no: 12,
    daysAgo: 41,
    body: `Plans change. Shift swaps let staff sort out cover between themselves, while you stay in control of who works when.

## Offer a shift

1. In the app, open the shift and tap **Offer shift**.
2. Choose **Swap** to trade for one of a colleague's shifts, or **Give away** to let someone else take it.
3. Tidepool only shows colleagues who are qualified for the position and free at that time.

## Accept a shift

Anyone who's eligible gets a notification. They tap **Accept**, and if it's a swap, choose which of their shifts to trade.

## Approval

By default a manager approves each swap before it takes effect. To change this:

1. Go to **Settings → Scheduling → Shift swaps**.
2. Choose one of:
   - **Always require approval**
   - **Approve automatically** when no overtime or rule is broken
   - **Never allow swaps**

Managers see pending swaps on the **Schedule** page with a small badge, and in **Requests**.

## Open shifts

Open shifts work in a similar way. When you publish a schedule with an open shift, eligible staff can claim it. If more than one person claims it, you choose who gets it, or let Tidepool pick the person with the fewest hours that week.

> **Tip:** Turn on **Notify nearby locations** for open shifts to reach staff who are qualified but usually work elsewhere.

## Something went wrong?

If a swap was approved by mistake, open the shift on the schedule and reassign it. Both people are notified of the change.`,
  },
  {
    category: 'scheduling',
    title: 'Set up locations and positions',
    slug: 'set-up-locations-and-positions',
    excerpt: 'Model where your team works and which roles each location needs.',
    status: 'Draft',
    views: 0,
    yes: 0,
    no: 0,
    daysAgo: 6,
    body: `Locations and positions are the building blocks of every schedule. Getting them right makes scheduling, reporting and payroll much simpler.

## Locations

A location is any place people work. Each one has its own schedule, address, time zone and opening hours.

1. Go to **Settings → Locations** and select **Add location**.
2. Enter a name your staff will recognise, such as "Harbour Street" rather than "Store 4".
3. Set the **address** and **time zone**. The time zone matters if you run sites in different regions.
4. Add **opening hours**. Tidepool warns you when a shift falls outside them.

## Positions

Positions describe the work being done: Barista, Shift lead, Picker, Nurse.

1. Open a location and go to the **Positions** tab.
2. Select **Add position**, then pick a colour so it's easy to spot on the schedule.
3. Optionally set a default **hourly rate**. People's own rates override it.

## Who can work where

On each person's profile, choose the locations and positions they're qualified for. Only qualified people are suggested when you fill a shift.

> **Tip:** Use a separate position for training shifts. You can report on training hours on their own without them affecting labour targets.

## Archiving

Archive a location you no longer use instead of deleting it. Its history stays in your reports.`,
  },
  {
    category: 'billing',
    title: 'Compare plans and change your plan',
    slug: 'compare-plans-and-change-your-plan',
    excerpt: 'What each plan includes, and what happens when you upgrade or downgrade.',
    status: 'Published',
    views: 1870,
    yes: 142,
    no: 21,
    daysAgo: 67,
    body: `Tidepool is billed per active staff member, per month. You only pay for people who were scheduled or clocked in during the billing period.

## Plans at a glance

| | Starter | Team | Business |
| --- | --- | --- | --- |
| Locations | 1 | Up to 10 | Unlimited |
| Shift swaps and open shifts | Yes | Yes | Yes |
| Time off and allowances | Basic | Yes | Yes |
| Payroll export | No | Yes | Yes |
| Single sign-on (SSO) | No | No | Yes |
| API access | No | No | Yes |

See current prices at tidepool.example/pricing.

## Change your plan

You need to be the workspace owner.

1. Go to **Settings → Billing**.
2. Select **Change plan** and choose the new plan.
3. Review the summary and confirm.

### Upgrading

Upgrades take effect immediately. You're charged a prorated amount for the rest of the current period on your next invoice.

### Downgrading

Downgrades take effect at the end of the current billing period. If you're using features the new plan doesn't include, such as more locations than it allows, Tidepool lists them first so nothing surprises you.

## Switching to annual billing

Annual billing saves two months compared with paying monthly. Choose **Switch to annual** on the billing page. We credit any unused time on your monthly plan.

> **Tip:** Archived staff don't count toward your bill. Archive seasonal workers at the end of the season and restore them when they return; their history is kept.`,
  },
  {
    category: 'billing',
    title: 'Download invoices and receipts',
    slug: 'download-invoices-and-receipts',
    excerpt: 'Find past invoices, send them to your finance team automatically, and update billing details.',
    status: 'Published',
    views: 1210,
    yes: 109,
    no: 5,
    daysAgo: 49,
    body: `Every payment to Tidepool comes with an invoice. You can download them at any time and have copies sent straight to your accounts team.

## Download an invoice

1. Go to **Settings → Billing → Invoices**.
2. Find the invoice by date or number.
3. Select **Download PDF**.

Each invoice shows the billing period, the number of active staff, any prorated changes and tax.

## Send invoices to someone else

1. On the billing page, open **Billing contacts**.
2. Add the email address, for example accounts@yourcompany.example.
3. Select **Save**. They'll receive every new invoice and receipt by email. They don't need a Tidepool account.

## Change the details on your invoices

Your company name, address and tax number appear on every invoice.

1. Go to **Settings → Billing → Billing details**.
2. Update the details and select **Save**.

Changes apply to future invoices. If you need a past invoice reissued with new details, contact us from the Help Center with the invoice number.

## Update your payment method

Select **Payment method → Replace card**. We accept major credit and debit cards, and annual Business customers can also pay by bank transfer.

> **Tip:** If a payment fails, we retry three times over a week and email the owner each time. Your team keeps full access while we retry.

## Can't find an invoice?

Invoices are only visible to owners and billing admins. Ask the workspace owner to add you under **Settings → Billing → Billing admins**.`,
  },
  {
    category: 'billing',
    title: 'Add a VAT or tax number',
    slug: 'add-a-vat-or-tax-number',
    excerpt: 'Add your VAT ID so it appears on invoices and, where it applies, VAT is reverse-charged.',
    status: 'Published',
    views: 640,
    yes: 48,
    no: 7,
    daysAgo: 33,
    body: `If your business is registered for VAT or a similar sales tax, add your number to Tidepool so it appears on your invoices.

## Add your VAT number

1. Go to **Settings → Billing → Billing details**.
2. Make sure your **country** is correct. It decides which tax rules apply.
3. Enter your number in **VAT / tax ID**, including the country prefix, for example DE123456789.
4. Select **Save**.

We check EU numbers against the official VIES service. If the check passes, you'll see a green **Verified** label.

## How VAT is charged

- **Inside the EU, outside our home country:** with a verified VAT number, the reverse-charge mechanism applies and no VAT is added to your invoice.
- **UK:** with a valid UK VAT number, VAT is reverse-charged in the same way.
- **Everywhere else:** local sales tax is added where we're required to collect it.

Changes apply from your next invoice. We can't remove VAT from invoices that were issued before your number was added.

## My number won't verify

1. Check the country prefix and that there are no spaces or punctuation.
2. Make sure the number is registered for cross-border trade. Some national numbers aren't.
3. The VIES service is sometimes unavailable. Try again later.

> **Tip:** Still stuck? Send us a request from the Help Center with a copy of your VAT registration certificate and we'll add it by hand.`,
  },
  {
    category: 'integrations',
    title: 'Sync shifts to Google Calendar or Outlook',
    slug: 'sync-shifts-to-google-calendar-or-outlook',
    excerpt: 'See your Tidepool shifts in the calendar you already use, updated automatically.',
    status: 'Published',
    views: 1530,
    yes: 121,
    no: 19,
    daysAgo: 55,
    body: `Calendar sync adds your shifts to Google Calendar or Outlook and keeps them up to date when your manager makes changes.

## Connect Google Calendar

1. Go to **Profile → Calendar sync**.
2. Select **Connect Google Calendar** and sign in with your Google account.
3. Choose which calendar shifts should go into. We suggest creating a new one called "Work shifts".
4. Select **Start syncing**.

## Connect Outlook or Microsoft 365

1. Go to **Profile → Calendar sync**.
2. Select **Connect Outlook** and sign in with your Microsoft account.
3. Pick a calendar and select **Start syncing**.

## What gets synced

- Published shifts, with the location address and position
- Changes and cancellations, usually within five minutes
- Approved time off, shown as all-day events

Draft shifts and other people's shifts are never synced.

## Use a calendar link instead

If you use Apple Calendar or another app, choose **Copy calendar link** and subscribe to it from your calendar app. Subscribed calendars refresh on the app's own schedule, which can take a few hours.

> **Tip:** Treat your calendar link like a password. Anyone who has it can see your shifts. Select **Reset link** if you've shared it by mistake.

## Shifts aren't appearing

Disconnect and reconnect the calendar from **Profile → Calendar sync**. If you recently changed your Google or Microsoft password, you'll need to sign in again.`,
  },
  {
    category: 'integrations',
    title: 'Connect Tidepool to Slack',
    slug: 'connect-tidepool-to-slack',
    excerpt: 'Post published schedules, open shifts and requests to Slack channels your team already reads.',
    status: 'Published',
    views: 720,
    yes: 54,
    no: 4,
    daysAgo: 27,
    body: `The Slack integration brings Tidepool updates into the channels your team already uses, so nobody misses an open shift.

## Install the Slack app

You need to be a Tidepool admin and allowed to install apps in your Slack workspace.

1. Go to **Settings → Integrations → Slack** and select **Connect**.
2. Pick your Slack workspace and select **Allow**.
3. Back in Tidepool, choose a channel for each location, for example #harbour-street-team.

## What gets posted

For each location you can turn these on or off:

- **Schedule published:** a summary of the week with a link to the full schedule
- **Open shifts:** each new open shift, with a **Claim** button
- **Swap requests:** for managers to approve from Slack
- **Time-off requests:** for managers to approve or decline

## Direct messages

Once staff link their Slack account under **Profile → Connected accounts**, they also get direct messages for their own shift changes and approvals.

> **Tip:** Use a separate managers channel for swap and time-off approvals, and a team channel for schedules and open shifts. It keeps the noise down for everyone.

## Disconnect

Go to **Settings → Integrations → Slack** and select **Disconnect**. Nothing is deleted from Tidepool, and past messages stay in Slack.`,
  },
  {
    category: 'integrations',
    title: 'Export timesheets to payroll',
    slug: 'export-timesheets-to-payroll',
    excerpt: 'Approve timesheets and send hours to your payroll provider or download them as a CSV.',
    status: 'Published',
    views: 1460,
    yes: 117,
    no: 22,
    daysAgo: 19,
    body: `Payroll export turns approved timesheets into a file, or a direct sync, your payroll provider understands. It's available on the Team and Business plans.

## Approve timesheets first

1. Go to **Timesheets** and choose the pay period.
2. Review each person's hours. Shifts with a missed clock-out or a large difference from the schedule are flagged.
3. Select **Approve** for each timesheet, or **Approve all** once everything looks right.

Only approved timesheets are exported.

## Export a CSV

1. Select **Export → CSV**.
2. Choose a format: **Standard**, or a preset for a common payroll provider.
3. Select **Download**.

The file includes regular hours, overtime, breaks, time off and pay rates for each person.

## Sync with a payroll provider

1. Go to **Settings → Integrations → Payroll**.
2. Choose your provider and sign in.
3. Match each Tidepool pay type (Regular, Overtime, Holiday) to the provider's equivalent.

After that, select **Export → Send to payroll** at the end of each period.

> **Tip:** Lock the pay period after exporting. Locked timesheets can't be edited by accident, and any late correction is clearly marked as an adjustment in the next period.

## Numbers don't match?

Check the **rounding** and **break** rules under **Settings → Timesheets**. Most differences come from rounding clock-in times or unpaid breaks being counted differently in each system.`,
  },
  {
    category: 'integrations',
    title: 'Get started with the Tidepool API',
    slug: 'get-started-with-the-tidepool-api',
    excerpt: 'Create an API key and make your first request to read shifts and staff.',
    status: 'Draft',
    views: 0,
    yes: 0,
    no: 0,
    daysAgo: 3,
    body: `The Tidepool REST API lets you read and update shifts, staff, locations and timesheets from your own systems. It's available on the Business plan.

## Create an API key

1. Go to **Settings → Integrations → API**.
2. Select **Create key**, give it a name such as "HR sync" and choose its scopes.
3. Copy the key. It's only shown once.

## Make your first request

1. Send a GET request to the shifts endpoint at api.tidepool.example, passing a start date.
2. Include your key as a bearer token in the request headers.
3. The response is a JSON list of shifts with their location, position, times and assigned person.

## Limits

- 120 requests per minute per key
- Lists return up to 200 items per page; use the cursor value in each response to get the next page

## Webhooks

Instead of polling, subscribe to events such as shift published and time off approved under **API → Webhooks**. Each delivery is signed so you can check it came from us.

> **Tip:** Create a separate key for each system that connects to Tidepool. If one is ever exposed, you can revoke it without breaking the others.

The full reference, with examples in several languages, is at docs.tidepool.example.`,
  },
  {
    category: 'account',
    title: 'Set up single sign-on with Okta or Azure AD',
    slug: 'set-up-single-sign-on-with-okta-or-azure-ad',
    excerpt: 'Let your team sign in with their company account using SAML single sign-on.',
    status: 'Published',
    views: 590,
    yes: 41,
    no: 8,
    daysAgo: 37,
    body: `Single sign-on (SSO) lets your team sign in to Tidepool with their company account. It's available on the Business plan and works with Okta, Microsoft Entra ID (Azure AD) and any SAML 2.0 identity provider.

## Before you start

You need to be a Tidepool admin and an admin in your identity provider. Have your company email domain ready, for example yourcompany.example.

## Set up Okta

1. In Okta, go to **Applications → Browse App Catalog** and add **Tidepool**.
2. Copy the **Metadata URL** from the app's Sign On tab.
3. In Tidepool, go to **Settings → Security → Single sign-on**, choose **Okta** and paste the URL.
4. Assign the people or groups who should have access in Okta.

## Set up Azure AD (Microsoft Entra ID)

1. In the Azure portal, go to **Enterprise applications → New application** and add **Tidepool**.
2. Under **Single sign-on**, choose **SAML** and download the **Federation Metadata XML**.
3. In Tidepool, choose **Azure AD** and upload the file.

## Test and turn it on

1. Select **Test connection** and sign in with your own company account.
2. When the test passes, choose who must use SSO: **Everyone**, or **Everyone except owners** so you always have a way in.
3. Select **Enforce SSO**.

> **Tip:** Turn on **Just-in-time provisioning** to create Tidepool accounts automatically the first time someone signs in. You can still choose their default role and location.

Staff without a company email, such as contractors, can keep signing in with a password if you add them as exceptions.`,
  },
  {
    category: 'account',
    title: 'Reset your password and turn on two-factor authentication',
    slug: 'reset-your-password-and-turn-on-two-factor-authentication',
    excerpt: 'Get back into your account, and add a second step to keep it secure.',
    status: 'Published',
    views: 1990,
    yes: 163,
    no: 24,
    daysAgo: 12,
    body: `## Reset a forgotten password

1. On the sign-in page, select **Forgot password?**
2. Enter the email address or mobile number you use for Tidepool.
3. Open the link we send you. It's valid for one hour.
4. Choose a new password with at least 10 characters.

Didn't get the email? Check your spam folder and make sure you're using the address your manager invited. If your workspace uses single sign-on, reset your password with your company's IT team instead.

## Change your password

Go to **Profile → Security → Change password**. You'll be signed out on other devices.

## Turn on two-factor authentication

Two-factor authentication (2FA) asks for a code from your phone each time you sign in on a new device.

1. Go to **Profile → Security** and select **Turn on two-factor**.
2. Scan the QR code with an authenticator app.
3. Enter the six-digit code to confirm.
4. Save your **backup codes** somewhere safe. Each one works once if you lose your phone.

> **Tip:** Admins can require 2FA for everyone under **Settings → Security**. People are asked to set it up the next time they sign in.

## Lost your phone?

Use one of your backup codes to sign in, then turn 2FA off and on again with your new phone. If you don't have a backup code, ask a workspace admin to reset two-factor for you from your staff profile.`,
  },
];

const DAY = 24 * 60 * 60 * 1000;

/** Knowledge base sample content. Returns how many articles were created. */
export async function seedKnowledgeBase(authorId: string): Promise<number> {
  const existing = await zite.articles.findAll({ limit: 1, fields: ['id'] });
  if (existing.records.length > 0) return 0;

  const { records: present } = await zite.categories.findAll({ fields: ['id', 'slug'], limit: 2000 });
  const idBySlug = new Map(present.map(c => [c.slug ?? '', c.id]));
  const missing = CATEGORIES.filter(c => !idBySlug.has(c.slug));
  if (missing.length > 0) {
    const offset = present.length;
    const { records } = await zite.categories.bulkCreate({
      records: missing.map((c, i) => ({ name: c.name, slug: c.slug, description: c.description, icon: c.icon, position: offset + i })),
    });
    records.forEach((r, i) => idBySlug.set(missing[i].slug, r.id));
  }
  const categoryId = new Map(CATEGORIES.map(c => [c.key, idBySlug.get(c.slug) ?? '']));

  const now = Date.now();
  const { records } = await zite.articles.bulkCreate({
    records: ARTICLES.map(a => ({
      title: a.title,
      slug: a.slug,
      categoryId: categoryId.get(a.category) ?? '',
      excerpt: a.excerpt,
      body: a.body,
      status: a.status,
      authorId,
      views: a.views,
      helpfulYes: a.yes,
      helpfulNo: a.no,
      publishedAt: a.status === 'Published' ? new Date(now - a.daysAgo * DAY).toISOString() : null,
    })),
  });
  return records.length;
}
