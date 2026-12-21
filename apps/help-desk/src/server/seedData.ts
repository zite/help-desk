/*
 * Sample data for a fictional scheduling and invoicing product, Tidepool. Every
 * domain is on the reserved `.example` TLD so the seed can ship as-is.
 */

export const SETTINGS = {
  companyName: 'Tidepool',
  helpCenterTitle: 'Tidepool Help Center',
  tagline: 'Guides, answers and a team that’s glad to help.',
  supportEmail: 'support@tidepool.example',
  csatEnabled: true,
  autoCloseDays: 4,
};

export const TEAMS = [
  { key: 'support', name: 'Support', description: 'General questions, onboarding and how-tos.' },
  { key: 'billing', name: 'Billing', description: 'Plans, invoices, refunds and payment issues.' },
  { key: 'technical', name: 'Technical', description: 'Bugs, integrations, SSO and the API.' },
];

export const AGENTS = [
  { key: 'maya', name: 'Maya Okafor', email: 'maya.okafor@tidepool.example', role: 'Admin', team: 'support' },
  { key: 'jonah', name: 'Jonah Reyes', email: 'jonah.reyes@tidepool.example', role: 'Agent', team: 'support' },
  { key: 'priya', name: 'Priya Raman', email: 'priya.raman@tidepool.example', role: 'Agent', team: 'billing' },
  { key: 'theo', name: 'Theo Lindqvist', email: 'theo.lindqvist@tidepool.example', role: 'Agent', team: 'technical' },
  { key: 'sofia', name: 'Sofia Marin', email: 'sofia.marin@tidepool.example', role: 'Agent', team: 'technical' },
];

export const ORGANIZATIONS = [
  { key: 'harbor', name: 'Harbor & Finch', domain: 'harborfinch.example', tier: 'Enterprise', notes: 'Renewal in March. Exec sponsor: Amara Chen. 220 seats across 6 offices.' },
  { key: 'kestrel', name: 'Kestrel Logistics', domain: 'kestrel.example', tier: 'Enterprise', notes: 'Uses Okta SSO and the API for nightly imports.' },
  { key: 'brightline', name: 'Brightline Studio', domain: 'brightline.example', tier: 'Business', notes: '' },
  { key: 'orbitwave', name: 'Orbitwave Media', domain: 'orbitwave.example', tier: 'Business', notes: 'Heavy calendar sync users.' },
  { key: 'mapleleaf', name: 'Mapleleaf Dental', domain: 'mapleleafdental.example', tier: 'Standard', notes: 'Three clinics, opening a fourth.' },
  { key: 'quill', name: 'Quill & Ink Co.', domain: 'quillandink.example', tier: 'Standard', notes: '' },
];

export const CUSTOMERS = [
  { key: 'amara', name: 'Amara Chen', email: 'amara.chen@harborfinch.example', org: 'harbor', title: 'Head of Operations', location: 'Boston, MA', phone: '+1 617 555 0142' },
  { key: 'rosa', name: 'Rosa Delgado', email: 'rosa.delgado@harborfinch.example', org: 'harbor', title: 'Compliance coordinator', location: 'Boston, MA', phone: '' },
  { key: 'ben', name: 'Ben Carter', email: 'ben.carter@harborfinch.example', org: 'harbor', title: 'Business analyst', location: 'Chicago, IL', phone: '' },
  { key: 'kwame', name: 'Kwame Mensah', email: 'kwame.mensah@kestrel.example', org: 'kestrel', title: 'IT lead', location: 'Rotterdam, NL', phone: '+31 10 555 0190' },
  { key: 'lena', name: 'Lena Fischer', email: 'lena.fischer@kestrel.example', org: 'kestrel', title: 'Finance manager', location: 'Hamburg, DE', phone: '' },
  { key: 'hannah', name: 'Hannah Brooks', email: 'hannah@brightline.example', org: 'brightline', title: 'Founder', location: 'Portland, OR', phone: '+1 503 555 0117' },
  { key: 'nadia', name: 'Nadia Petrova', email: 'nadia@brightline.example', org: 'brightline', title: 'Design lead', location: 'Portland, OR', phone: '' },
  { key: 'marcus', name: 'Marcus Webb', email: 'marcus@orbitwave.example', org: 'orbitwave', title: 'Executive producer', location: 'London, UK', phone: '' },
  { key: 'samir', name: 'Samir Haddad', email: 'samir@orbitwave.example', org: 'orbitwave', title: 'Platform engineer', location: 'London, UK', phone: '' },
  { key: 'diego', name: 'Diego Alvarez', email: 'diego@mapleleafdental.example', org: 'mapleleaf', title: 'Office manager', location: 'Austin, TX', phone: '+1 512 555 0163' },
  { key: 'oliver', name: 'Oliver Grant', email: 'oliver@quillandink.example', org: 'quill', title: 'Owner', location: 'Edinburgh, UK', phone: '' },
  { key: 'yuki', name: 'Yuki Tanaka', email: 'yuki.tanaka@mail.example', org: null, title: '', location: 'Osaka, JP', phone: '' },
];

export const TAGS = [
  { name: 'billing', color: '#b5662a' },
  { name: 'refund', color: '#a24f6f' },
  { name: 'invoice', color: '#8a6a3c' },
  { name: 'bug', color: '#c0392b' },
  { name: 'login', color: '#5a6fb3' },
  { name: 'sso', color: '#3f7fa6' },
  { name: 'integrations', color: '#2f7d73' },
  { name: 'onboarding', color: '#6d8a2f' },
  { name: 'feature-request', color: '#9a5aa0' },
  { name: 'mobile', color: '#c08a1f' },
  { name: 'security', color: '#6b6760' },
];

export const SLA_POLICIES = [
  { name: 'Urgent', priority: 'Urgent', firstResponseMinutes: 30, resolutionMinutes: 240 },
  { name: 'High', priority: 'High', firstResponseMinutes: 120, resolutionMinutes: 480 },
  { name: 'Normal', priority: 'Normal', firstResponseMinutes: 480, resolutionMinutes: 2880 },
  { name: 'Low', priority: 'Low', firstResponseMinutes: 1440, resolutionMinutes: 5760 },
];

export const MACROS = [
  {
    title: 'Ask for more details',
    body: 'Thanks for reaching out, {{first_name}}! To dig into this, could you send:\n\n- The steps you took right before it happened\n- A screenshot or screen recording if you have one\n- The browser or app version you’re on\n\nAs soon as I have those I’ll take it from there.',
    setStatus: 'Pending',
    setPriority: '',
    addTags: '',
    uses: 42,
  },
  {
    title: 'Refund approved',
    body: 'Hi {{first_name}}, I’ve issued a full refund for the duplicate charge. It usually lands back on your card within 5–7 business days, depending on your bank.\n\nSorry for the hassle, and thanks for flagging it so quickly.',
    setStatus: 'Solved',
    setPriority: '',
    addTags: 'refund,billing',
    uses: 17,
  },
  {
    title: 'Escalated to engineering',
    body: 'Thanks for your patience, {{first_name}}. I’ve reproduced this and passed it to our engineering team with everything you sent. I’ll update you here as soon as there’s a fix, and you don’t need to do anything in the meantime.',
    setStatus: 'On hold',
    setPriority: '',
    addTags: 'bug',
    uses: 23,
  },
  {
    title: 'Password and 2FA reset',
    body: 'Hi {{first_name}}, here’s how to get back in:\n\n1. Go to the sign-in page and choose **Forgot password**\n2. Follow the link in the email (it’s valid for 30 minutes)\n3. Set up two-factor again from **Settings → Security**\n\nIf the email doesn’t arrive in a few minutes, check spam or reply here and I’ll send it manually.',
    setStatus: 'Pending',
    setPriority: '',
    addTags: 'login',
    uses: 31,
  },
  {
    title: 'Feature request logged',
    body: 'Love this idea, {{first_name}}. I’ve added it to our product feedback board with your use case attached, which really does help the team prioritise. I can’t promise a date, but I’ll let you know here if it ships.',
    setStatus: 'Solved',
    setPriority: '',
    addTags: 'feature-request',
    uses: 12,
  },
  {
    title: 'Closing after no reply',
    body: 'Hi {{first_name}}, I haven’t heard back so I’ll close this for now. If anything’s still not right, just reply to this email and it’ll come straight back to me.',
    setStatus: 'Solved',
    setPriority: '',
    addTags: '',
    uses: 8,
  },
];

export const VIEWS = [
  { name: 'Urgent and high', filters: { priorities: ['Urgent', 'High'] }, position: 1 },
  { name: 'Billing questions', filters: { tags: ['billing', 'invoice', 'refund'] }, position: 2 },
  { name: 'Bugs', filters: { tags: ['bug'] }, position: 3 },
];

type Msg = [who: 'customer' | string, minutesAgo: number, body: string, kind?: 'Note'];

export type SeedTicket = {
  subject: string;
  status: string;
  priority: string;
  channel: string;
  customer: string;
  assignee: string | null;
  team: string;
  tags: string[];
  openedMinutesAgo: number;
  messages: Msg[];
  csat?: { rating: 'Good' | 'Bad'; comment?: string };
  snoozeHours?: number;
};

export const TICKETS: SeedTicket[] = [
  {
    subject: 'SSO login loop after switching to Okta',
    status: 'Open',
    priority: 'Urgent',
    channel: 'Email',
    customer: 'kwame',
    assignee: 'me',
    team: 'technical',
    tags: ['sso', 'login'],
    openedMinutesAgo: 52,
    messages: [
      ['customer', 52, 'Hi team,\n\nWe moved our identity provider from Google Workspace to Okta this morning. Since then, about half our staff get stuck in a redirect loop when they sign in: Tidepool sends them to Okta, Okta says they’re signed in, and they land back on the Tidepool sign-in page.\n\nWe have 140 people starting shifts at 6am tomorrow. Can someone look at this urgently?\n\nKwame'],
      ['theo', 38, 'Checked the SAML logs: the assertions are arriving with the email as `NameID` but Kestrel’s old Google accounts used a different alias for some people. Probably needs the attribute mapping changed on their side, or we relink the accounts.', 'Note'],
    ],
  },
  {
    subject: 'Charged twice for the October invoice',
    status: 'New',
    priority: 'High',
    channel: 'Email',
    customer: 'lena',
    assignee: null,
    team: 'billing',
    tags: ['billing', 'refund', 'invoice'],
    openedMinutesAgo: 96,
    messages: [
      ['customer', 96, 'Hello,\n\nOur card statement shows two charges of €2,340.00 on 1 October, both referencing invoice TP-20931. We only have one subscription. Could you refund the duplicate and confirm in writing for our accounts team?\n\nThank you,\nLena Fischer\nFinance, Kestrel Logistics'],
    ],
  },
  {
    subject: 'Calendar sync stopped updating',
    status: 'Open',
    priority: 'Normal',
    channel: 'Email',
    customer: 'marcus',
    assignee: 'me',
    team: 'technical',
    tags: ['integrations'],
    openedMinutesAgo: 320,
    messages: [
      ['customer', 320, 'Our Google Calendar stopped picking up new Tidepool shifts sometime yesterday. Existing events are still there but nothing new has appeared since Tuesday afternoon.'],
      ['theo', 260, 'Hi Marcus, thanks for the heads-up. Could you try disconnecting and reconnecting Google from **Settings → Integrations**? Google sometimes expires the token after a password change. Let me know what you see.'],
      ['customer', 41, 'Reconnected it and now it says “Connected” but still nothing new comes through. I also see a little warning icon next to two of our calendars.'],
    ],
  },
  {
    subject: 'How do I add a new clinic location?',
    status: 'New',
    priority: 'Low',
    channel: 'Help center',
    customer: 'diego',
    assignee: null,
    team: 'support',
    tags: ['onboarding'],
    openedMinutesAgo: 22,
    messages: [['customer', 22, 'We’re opening our fourth clinic next month. How do I add it as a separate location so staff only see their own schedule?']],
  },
  {
    subject: 'CSV export is missing our custom fields',
    status: 'Pending',
    priority: 'Normal',
    channel: 'Email',
    customer: 'amara',
    assignee: 'jonah',
    team: 'support',
    tags: ['bug'],
    openedMinutesAgo: 1460,
    messages: [
      ['customer', 1460, 'When I export the staff list to CSV, the three custom fields we added (Badge ID, Union, Cost centre) aren’t included. They show up fine in the app.'],
      ['jonah', 190, 'Hi Amara, thanks for flagging this. I tried an export on a test workspace and the custom fields do come through there, so I suspect it’s the export template. Could you tell me which template you pick in the export dialog, and whether you’re on the web app or the desktop app?'],
    ],
  },
  {
    subject: 'Moving to an annual plan with 40 more seats',
    status: 'Open',
    priority: 'Normal',
    channel: 'Chat',
    customer: 'ben',
    assignee: 'priya',
    team: 'billing',
    tags: ['billing'],
    openedMinutesAgo: 185,
    messages: [
      ['customer', 185, 'Hi! We’d like to move from monthly to annual billing and add 40 seats for our Chicago team. Is there a discount for annual, and can it start on the 1st of next month?'],
      ['priya', 150, 'Hi Ben, yes to both! Annual is 15% off list, and we can line the start date up with the 1st. I’m drafting a quote with the extra 40 seats now.'],
      ['priya', 148, 'Harbor & Finch is up for renewal in March. Check with Maya whether we co-term the new seats or start a fresh annual term.', 'Note'],
    ],
  },
  {
    subject: 'Mobile app crashes when attaching photos',
    status: 'Open',
    priority: 'High',
    channel: 'Email',
    customer: 'nadia',
    assignee: 'sofia',
    team: 'technical',
    tags: ['bug', 'mobile'],
    openedMinutesAgo: 430,
    messages: [
      ['customer', 430, 'The iOS app closes instantly whenever I try to attach a photo to a shift note. iPhone 15, iOS 18.1, app version 4.12.0.'],
      ['sofia', 380, 'Thanks Nadia, that’s really useful. We’ve had two similar reports on iOS 18.1 today. Does it happen with photos taken in the moment, or only ones picked from your library?'],
      ['customer', 300, 'Both, unfortunately.'],
    ],
  },
  {
    subject: 'Request for your SOC 2 Type II report',
    status: 'On hold',
    priority: 'Normal',
    channel: 'Email',
    customer: 'rosa',
    assignee: 'maya',
    team: 'support',
    tags: ['security'],
    openedMinutesAgo: 2900,
    messages: [
      ['customer', 2900, 'As part of our annual vendor review, could you share your latest SOC 2 Type II report and a completed security questionnaire?'],
      ['maya', 2700, 'Hi Rosa, happy to help. The report is shared under NDA. I’ve asked our security team to send the NDA over and will follow up with the report once it’s signed.'],
      ['maya', 2690, 'Waiting on security to send the NDA. Follow up Thursday if nothing.', 'Note'],
    ],
  },
  {
    subject: 'Team members aren’t receiving invite emails',
    status: 'Open',
    priority: 'High',
    channel: 'Email',
    customer: 'hannah',
    assignee: 'me',
    team: 'support',
    tags: ['onboarding'],
    openedMinutesAgo: 140,
    messages: [
      ['customer', 140, 'I invited six new people this morning and none of them have the email. I’ve tried resending twice.'],
      ['me', 95, 'Hi Hannah, sorry about that! Invites come from **no-reply@tidepool.example**. Could you ask one of them to check spam, and if your company filters mail, add that address to the allow list? I’ve also resent the invites from our side.'],
      ['customer', 26, 'Found them in quarantine, our IT had a new filter. Five are in now but Nadia still can’t see hers at all.'],
    ],
  },
  {
    subject: 'API returns 429 during our nightly import',
    status: 'Pending',
    priority: 'Normal',
    channel: 'Email',
    customer: 'samir',
    assignee: 'theo',
    team: 'technical',
    tags: ['integrations'],
    openedMinutesAgo: 1600,
    snoozeHours: 16,
    messages: [
      ['customer', 1600, 'Our nightly job pushes about 12,000 shift updates and starts failing with 429 Too Many Requests after roughly 3,000 calls. Is there a higher limit for Business plans?'],
      ['theo', 1300, 'Hi Samir, the limit is 10 requests a second per workspace. The bulk endpoint (`POST /v2/shifts/batch`) takes 500 updates per call, which would bring your job down to about 24 requests. Want to give that a try tonight and let me know how it goes?'],
    ],
  },
  {
    subject: 'Feature idea: shifts that repeat every other week',
    status: 'Solved',
    priority: 'Low',
    channel: 'Help center',
    customer: 'oliver',
    assignee: 'jonah',
    team: 'support',
    tags: ['feature-request'],
    openedMinutesAgo: 4400,
    csat: { rating: 'Good', comment: 'Quick and friendly, thanks Jonah.' },
    messages: [
      ['customer', 4400, 'We run fortnightly rotas. Any chance you could add a “repeat every 2 weeks” option?'],
      ['jonah', 4300, 'Love this idea, Oliver. I’ve added it to our product feedback board with your use case attached. In the meantime you can copy a week forward with **Schedule → Copy week**, which saves most of the clicking.'],
    ],
  },
  {
    subject: 'Reset two-factor for an employee who left',
    status: 'Solved',
    priority: 'High',
    channel: 'Email',
    customer: 'amara',
    assignee: 'me',
    team: 'technical',
    tags: ['login', 'security'],
    openedMinutesAgo: 2950,
    csat: { rating: 'Good' },
    messages: [
      ['customer', 2950, 'One of our managers left last week and we need to hand her schedules to someone else, but her account has 2FA on her personal phone.'],
      ['me', 2890, 'Hi Amara, as a workspace owner you can transfer her schedules without signing in as her: **People → (her name) → Transfer ownership**. Then deactivate the account. I’ve also cleared her 2FA from our side so nothing is left dangling.'],
      ['customer', 2860, 'Perfect, done. Thank you!'],
    ],
  },
  {
    subject: 'Invoice needs our VAT number',
    status: 'Solved',
    priority: 'Normal',
    channel: 'Email',
    customer: 'lena',
    assignee: 'priya',
    team: 'billing',
    tags: ['invoice'],
    openedMinutesAgo: 5800,
    csat: { rating: 'Good' },
    messages: [
      ['customer', 5800, 'Could you reissue invoice TP-20112 with our VAT number DE 318 442 901?'],
      ['priya', 5600, 'Done! The corrected invoice is attached to your billing page, and future invoices will include the VAT number automatically.'],
    ],
  },
  {
    subject: 'Shared schedule shows the wrong timezone',
    status: 'Solved',
    priority: 'Normal',
    channel: 'Chat',
    customer: 'yuki',
    assignee: 'sofia',
    team: 'technical',
    tags: ['bug'],
    openedMinutesAgo: 7300,
    csat: { rating: 'Bad', comment: 'It got fixed but took a few back-and-forths to get a real answer.' },
    messages: [
      ['customer', 7300, 'When I share my schedule link with my team in Osaka it shows times in UTC, not JST.'],
      ['sofia', 6900, 'Hi Yuki, could you check the timezone under Settings → Profile?'],
      ['customer', 6500, 'It already says Asia/Tokyo.'],
      ['sofia', 5900, 'Thanks for checking. Found it: shared links were ignoring the owner’s timezone. A fix went out this morning, so a refresh should show JST now.'],
    ],
  },
  {
    subject: 'Please close our workspace and delete our data',
    status: 'Closed',
    priority: 'Low',
    channel: 'Email',
    customer: 'yuki',
    assignee: 'maya',
    team: 'support',
    tags: ['security'],
    openedMinutesAgo: 13000,
    messages: [
      ['customer', 13000, 'We’ve finished our trial project, so please close the workspace “Yuki test” and delete the data.'],
      ['maya', 12800, 'All done, Yuki. The workspace is closed and its data will be permanently deleted within 30 days, as described in our data retention policy. Thanks for giving Tidepool a try!'],
    ],
  },
  {
    subject: 'Where do I find the audit log?',
    status: 'Solved',
    priority: 'Low',
    channel: 'Chat',
    customer: 'ben',
    assignee: 'me',
    team: 'support',
    tags: [],
    openedMinutesAgo: 1500,
    messages: [
      ['customer', 1500, 'Quick one: is there a log of who changed a schedule?'],
      ['me', 1480, 'There is! **Settings → Audit log** shows every change with who made it and when. You can filter it by person or by schedule.'],
    ],
  },
  {
    subject: 'Bulk import of 300 staff from a spreadsheet',
    status: 'New',
    priority: 'Normal',
    channel: 'Help center',
    customer: 'kwame',
    assignee: null,
    team: 'support',
    tags: ['onboarding'],
    openedMinutesAgo: 9,
    messages: [['customer', 9, 'We have 300 drivers to add from a spreadsheet. Is there a template for the import, and can it set their home depot at the same time?']],
  },
  {
    subject: 'Payment failed: card declined at renewal',
    status: 'Pending',
    priority: 'Urgent',
    channel: 'Email',
    customer: 'hannah',
    assignee: 'priya',
    team: 'billing',
    tags: ['billing'],
    openedMinutesAgo: 230,
    messages: [
      ['customer', 230, 'Got an email that our renewal payment failed. We don’t want the workspace to lock, what do we do?'],
      ['priya', 212, 'Hi Hannah, no lockout for 14 days, so you’re safe. You can update the card under **Settings → Billing → Payment method**, and I’ll retry the charge as soon as you let me know.'],
    ],
  },
];

/** Subjects for older, already-resolved tickets so reports have a month of history. */
export const HISTORY_SUBJECTS = [
  ['How do I swap shifts with a colleague?', 'onboarding'],
  ['Receipt for last month’s payment', 'invoice'],
  ['Can’t sign in on the Android app', 'login'],
  ['Slack notifications arrive twice', 'integrations'],
  ['Change the owner of our workspace', ''],
  ['Add a cost centre to each location', 'feature-request'],
  ['Update billing email address', 'billing'],
  ['Payroll export rounds minutes wrong', 'bug'],
  ['Set up SAML with Azure AD', 'sso'],
  ['Remove a former employee', ''],
  ['Refund for unused seats', 'refund'],
  ['Shift reminders not sent by SMS', 'bug'],
  ['Connect Outlook calendar', 'integrations'],
  ['Discount for a nonprofit', 'billing'],
  ['Copy last week’s schedule', 'onboarding'],
] as const;
