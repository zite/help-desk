import { z } from 'zod/v3';

export const agentSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.string(),
  teamId: z.string().nullable(),
  active: z.boolean(),
  signature: z.string(),
});

export const ticketRowSchema = z.object({
  id: z.string(),
  number: z.number(),
  subject: z.string(),
  status: z.string(),
  priority: z.string(),
  channel: z.string(),
  customerId: z.string().nullable(),
  customerName: z.string(),
  customerEmail: z.string(),
  organizationId: z.string().nullable(),
  organizationName: z.string().nullable(),
  tier: z.string().nullable(),
  assigneeId: z.string().nullable(),
  teamId: z.string().nullable(),
  tags: z.array(z.string()),
  preview: z.string(),
  createdAt: z.string(),
  lastMessageAt: z.string().nullable(),
  lastCustomerMessageAt: z.string().nullable(),
  firstResponseAt: z.string().nullable(),
  firstResponseDueAt: z.string().nullable(),
  resolutionDueAt: z.string().nullable(),
  solvedAt: z.string().nullable(),
  snoozedUntil: z.string().nullable(),
  awaitingAgent: z.boolean(),
  csatRating: z.string().nullable(),
});

export const messageSchema = z.object({
  id: z.string(),
  ticketId: z.string(),
  body: z.string(),
  kind: z.string(),
  authorType: z.string(),
  authorId: z.string().nullable(),
  authorName: z.string(),
  sentAt: z.string(),
});

export const customerSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  organizationId: z.string().nullable(),
  phone: z.string(),
  title: z.string(),
  location: z.string(),
  notes: z.string(),
  createdAt: z.string(),
});

export const organizationSchema = z.object({
  id: z.string(),
  name: z.string(),
  domain: z.string(),
  tier: z.string(),
  notes: z.string(),
});

/** The shape ticket patches take, shared by single and bulk updates. */
export const ticketPatchSchema = z.object({
  status: z.enum(['New', 'Open', 'Pending', 'On hold', 'Solved', 'Closed']).optional(),
  priority: z.enum(['Urgent', 'High', 'Normal', 'Low']).optional(),
  assigneeId: z.string().nullable().optional(),
  teamId: z.string().nullable().optional(),
  tags: z.array(z.string().trim().toLowerCase().min(1).max(40)).max(20).optional(),
  addTags: z.array(z.string().trim().toLowerCase().min(1).max(40)).max(20).optional(),
  snoozedUntil: z.string().nullable().optional(),
  subject: z.string().trim().min(1).max(300).optional(),
  customerId: z.string().optional(),
});

export type TicketRow = z.infer<typeof ticketRowSchema>;
export type TicketPatch = z.infer<typeof ticketPatchSchema>;
export type Agent = z.infer<typeof agentSchema>;
