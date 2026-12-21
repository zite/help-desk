import type { BootstrapOutputType } from '../functions/bootstrap.functions';
import type { GetTicketOutputType } from '../functions/getTicket.functions';
import type { ListTicketsOutputType } from '../functions/listTickets.functions';

export type Workspace = BootstrapOutputType;
export type Agent = Workspace['me'];
export type Team = Workspace['teams'][number];
export type Tag = Workspace['tags'][number];
export type Macro = Workspace['macros'][number];
export type SavedView = Workspace['views'][number];
export type TicketRow = ListTicketsOutputType['tickets'][number];
export type TicketDetail = GetTicketOutputType;
export type Message = GetTicketOutputType['messages'][number];

export type TicketPatch = {
  status?: 'New' | 'Open' | 'Pending' | 'On hold' | 'Solved' | 'Closed';
  priority?: 'Urgent' | 'High' | 'Normal' | 'Low';
  assigneeId?: string | null;
  teamId?: string | null;
  tags?: string[];
  addTags?: string[];
  snoozedUntil?: string | null;
  subject?: string;
  customerId?: string;
};

export type QueueFilters = {
  statuses?: string[];
  priorities?: string[];
  assigneeIds?: string[];
  teamIds?: string[];
  tags?: string[];
  channels?: string[];
};

export type SortKey = 'waiting' | 'recent' | 'priority' | 'sla' | 'created';
