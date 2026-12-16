import { randomUUID } from 'node:crypto';
import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { TicketCategory, TicketPriority, TicketStatus, UserRole } from '@yatri/types';
import { PrismaService } from '../../common/prisma.service';

export interface SupportMessageEntry {
  id: string;
  ticketId: string;
  authorId: string;
  authorRole: UserRole;
  body: string;
  isInternalNote: boolean;
  createdAtIso: string;
}

export interface SupportTicketRecord {
  id: string;
  requesterId: string;
  requesterEmailMasked: string;
  rideId: string | null;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  subject: string;
  description: string;
  assignedAgentId: string | null;
  escalatedToSafety: boolean;
  messages: SupportMessageEntry[];
  createdAtIso: string;
  updatedAtIso: string;
  resolvedAtIso: string | null;
}

@Injectable()
export class SupportService {
  private readonly tickets = new Map<string, SupportTicketRecord>();

  constructor(private readonly prisma: PrismaService) {}

  private redactInternalNotes(
    ticket: SupportTicketRecord,
    viewerRole: UserRole,
  ): SupportTicketRecord {
    if (viewerRole === UserRole.SUPPORT_AGENT || viewerRole === UserRole.ADMIN) {
      return ticket;
    }
    return {
      ...ticket,
      messages: ticket.messages.filter((m) => !m.isInternalNote),
    };
  }

  createTicket(
    requesterId: string,
    requesterEmail: string,
    input: {
      rideId?: string;
      category: TicketCategory;
      priority: TicketPriority;
      subject: string;
      description: string;
    },
  ): SupportTicketRecord {
    const nowIso = new Date().toISOString();
    const atIdx = requesterEmail.indexOf('@');
    const maskedEmail =
      atIdx > 1 ? `${requesterEmail[0]}***@${requesterEmail.slice(atIdx + 1)}` : '***@yatri.in';

    const ticket: SupportTicketRecord = {
      id: `tkt_${randomUUID()}`,
      requesterId,
      requesterEmailMasked: maskedEmail,
      rideId: input.rideId ?? null,
      category: input.category,
      priority: input.priority,
      status: TicketStatus.OPEN,
      subject: input.subject,
      description: input.description,
      assignedAgentId: null,
      escalatedToSafety: input.category === TicketCategory.SAFETY_ESCALATION,
      messages: [],
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      resolvedAtIso: null,
    };

    this.tickets.set(ticket.id, ticket);
    return ticket;
  }

  listTickets(
    callerId: string,
    callerRole: UserRole,
    filters?: { status?: TicketStatus; category?: TicketCategory; priority?: TicketPriority },
  ): SupportTicketRecord[] {
    let items = [...this.tickets.values()];
    if (callerRole !== UserRole.SUPPORT_AGENT && callerRole !== UserRole.ADMIN) {
      items = items.filter((t) => t.requesterId === callerId);
    }
    if (filters?.status) items = items.filter((t) => t.status === filters.status);
    if (filters?.category) items = items.filter((t) => t.category === filters.category);
    if (filters?.priority) items = items.filter((t) => t.priority === filters.priority);
    return items.map((t) => this.redactInternalNotes(t, callerRole));
  }

  getTicketOrThrow(id: string, callerId: string, callerRole: UserRole): SupportTicketRecord {
    const ticket = this.tickets.get(id);
    if (!ticket) {
      throw new NotFoundException('Support ticket not found');
    }
    if (
      callerRole !== UserRole.SUPPORT_AGENT &&
      callerRole !== UserRole.ADMIN &&
      ticket.requesterId !== callerId
    ) {
      throw new ForbiddenException('Access denied for support ticket');
    }
    return this.redactInternalNotes(ticket, callerRole);
  }

  assignTicket(id: string, agentId: string): SupportTicketRecord {
    const ticket = this.tickets.get(id);
    if (!ticket) throw new NotFoundException('Support ticket not found');
    ticket.assignedAgentId = agentId;
    if (ticket.status === TicketStatus.OPEN) {
      ticket.status = TicketStatus.IN_PROGRESS;
    }
    ticket.updatedAtIso = new Date().toISOString();
    return ticket;
  }

  addMessage(
    id: string,
    authorId: string,
    authorRole: UserRole,
    input: { body: string; isInternalNote?: boolean; nextStatus?: TicketStatus },
  ): SupportTicketRecord {
    const ticket = this.tickets.get(id);
    if (!ticket) throw new NotFoundException('Support ticket not found');

    const isStaff = authorRole === UserRole.SUPPORT_AGENT || authorRole === UserRole.ADMIN;
    if (!isStaff && ticket.requesterId !== authorId) {
      throw new ForbiddenException('Access denied for support ticket');
    }
    if (input.isInternalNote && !isStaff) {
      throw new ForbiddenException('Only Support Agents or Admins may author internal notes');
    }

    const nowIso = new Date().toISOString();
    ticket.messages.push({
      id: `smsg_${randomUUID()}`,
      ticketId: ticket.id,
      authorId,
      authorRole,
      body: input.body,
      isInternalNote: Boolean(input.isInternalNote),
      createdAtIso: nowIso,
    });

    if (input.nextStatus && isStaff) {
      ticket.status = input.nextStatus;
      if (input.nextStatus === TicketStatus.RESOLVED || input.nextStatus === TicketStatus.CLOSED) {
        ticket.resolvedAtIso = nowIso;
      }
    }
    ticket.updatedAtIso = nowIso;
    return this.redactInternalNotes(ticket, authorRole);
  }

  escalateTicket(id: string, actorId: string, reason: string): SupportTicketRecord {
    const ticket = this.tickets.get(id);
    if (!ticket) throw new NotFoundException('Support ticket not found');
    const nowIso = new Date().toISOString();
    ticket.status = TicketStatus.ESCALATED;
    ticket.priority = TicketPriority.URGENT;
    ticket.escalatedToSafety = true;
    ticket.messages.push({
      id: `smsg_${randomUUID()}`,
      ticketId: ticket.id,
      authorId: actorId,
      authorRole: UserRole.SUPPORT_AGENT,
      body: `Escalated to Safety & Resolution Desk: ${reason}`,
      isInternalNote: true,
      createdAtIso: nowIso,
    });
    ticket.updatedAtIso = nowIso;
    return ticket;
  }

  getAnalytics() {
    const all = [...this.tickets.values()];
    const resolved = all.filter(
      (t) => t.status === TicketStatus.RESOLVED || t.status === TicketStatus.CLOSED,
    );
    return {
      totalTickets: all.length,
      openTickets: all.filter((t) => t.status === TicketStatus.OPEN).length,
      escalatedTickets: all.filter((t) => t.status === TicketStatus.ESCALATED).length,
      resolvedTickets: resolved.length,
      dbConnected: this.prisma.isConnected(),
    };
  }
}
